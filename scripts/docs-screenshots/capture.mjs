#!/usr/bin/env node
// Captures the user-guide screenshots declared in shots.mjs against a running app,
// reusing the session saved by login.mjs. All domain data is anonymised on the network
// layer (see anonymize.mjs) and every shot is scanned for leaks before it is written.
//
// Usage:
//   node scripts/docs-screenshots/capture.mjs                 # all shots
//   node scripts/docs-screenshots/capture.mjs --only <id>     # one shot (repeatable / comma list)
//   node scripts/docs-screenshots/capture.mjs --module <dir>  # shots writing into docs/user-guide/<dir>
//   node scripts/docs-screenshots/capture.mjs --list          # print shot ids
// Options: --base-url <url> (default http://localhost:5001), --api-url <url> (default
// http://localhost:50000/v1, used to find demo systems), --scale <1|2> (default 2), --headed

import { access, mkdir, readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { chromium } from '@playwright/test'

import { createAnonymizer, findLeaks } from './anonymize.mjs'
import { findTargets, SHOTS } from './shots.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '..', '..')
const USER_GUIDE = path.join(ROOT, 'docs', 'user-guide')
const STATE_PATH = path.join(HERE, '.auth', 'state.json')
const VIEWPORT = { height: 900, width: 1440 }
const SETTLE_TIMEOUT_MS = 30_000
const EXIT_SESSION_EXPIRED = 2

// Hides toasts, the Next.js dev indicator and animations so shots are stable.
const HIDE_TOASTS_CSS = '[data-sonner-toaster] { display: none !important; }'
const STABILIZE_CSS = `
    nextjs-portal, .tsqd-open-btn-container { display: none !important; }
    *, *::before, *::after {
        animation-duration: 0s !important; animation-delay: 0s !important;
        transition-duration: 0s !important; transition-delay: 0s !important;
        caret-color: transparent !important;
    }
`

const args = process.argv.slice(2)
const argValues = name =>
    args.flatMap((arg, index) => (arg === name ? (args[index + 1] ?? '').split(',') : []))
const argValue = name => argValues(name)[0]

const BASE_URL = argValue('--base-url') ?? process.env.DOCS_BASE_URL ?? 'http://localhost:5001'
const API_URL = argValue('--api-url') ?? process.env.DOCS_API_URL ?? 'http://localhost:50000/v1'
const SCALE = Number(argValue('--scale') ?? 2)
const ONLY = new Set(argValues('--only').filter(Boolean))
const MODULES = new Set(argValues('--module').filter(Boolean))

class SessionExpiredError extends Error {}

const anonymizer = createAnonymizer()
const APP_ORIGIN = new URL(BASE_URL).origin
// App assets that may load as-is. `/_next/image` serves (possibly real) photos, so it is excluded.
const APP_STATIC = /^\/(_next\/(?!image)|favicon|images\/|icons\/|[\w-]+\.(svg|png|ico|webp)$)/
const PLACEHOLDER_IMAGE = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="120" viewBox="0 0 160 120">
<rect width="160" height="120" fill="#e4e4e7"/><path d="M50 82l22-26 16 18 10-12 16 20z" fill="#a1a1aa"/>
<circle cx="104" cy="44" r="8" fill="#a1a1aa"/></svg>`

// Endpoints that only return UI vocabulary (the system-type taxonomy) — kept as they are.
const VOCABULARY_ENDPOINT =
    /\/system\/(system-type-groups?|system-type)(\/|$)|\/codebook\/(SYSTEM_TYPE|SYSTEM_IMPORTANCE|ITEM_USAGE|ITEM_CONDITION_STATUS|SYSTEM_ATTRIBUTE|CATALOGUE_CATEGORY)\b/

// Codebooks of organisational data: their entries get the matching kind of fake value.
const CODEBOOK_CONTEXT = { EMPLOYEE: 'person', LOCATION: 'location', SUPPLIER: 'company', SUB_ZONE: 'zone', TEAM: 'team', ZONE: 'zone' }
const contextOf = url => CODEBOOK_CONTEXT[url.pathname.match(/\/codebook\/([A-Z_]+)/)?.[1]] ?? 'system'

// `/_next/image` is an app asset only when it optimises a file from the app's own public folder.
const isNextImageOfAppAsset = url =>
    url.pathname === '/_next/image' && /^\/(?!api\/)[\w\-/.]+$/.test(url.searchParams.get('url') ?? '')
const isAppStatic = url =>
    url.origin === APP_ORIGIN && (APP_STATIC.test(url.pathname) || isNextImageOfAppAsset(url))
const isDataRequest = url =>
    url.href.startsWith(API_URL) || (url.origin === APP_ORIGIN && url.pathname.startsWith('/api/'))
const isFetch = request => ['fetch', 'xhr', 'eventsource', 'other'].includes(request.resourceType())

// Data responses that could not be anonymised, per page: the shot fails if there are any.
const blockedResponses = new WeakMap()
const blockResponse = (route, request, reason) => {
    const page = request.frame()?.page()
    if (page) blockedResponses.set(page, [...(blockedResponses.get(page) ?? []), reason])
    return route.fulfill({ body: '', status: 502 })
}

const fulfillPlaceholderImage = route =>
    route.fulfill({ body: PLACEHOLDER_IMAGE, contentType: 'image/svg+xml', status: 200 })

// Anonymises every data response and replaces every non-app image (photos, avatars).
async function anonymizeRoute(route) {
    const request = route.request()
    const url = new URL(request.url())
    if (request.resourceType() === 'image' && !isAppStatic(url)) return fulfillPlaceholderImage(route)
    if (!isDataRequest(url)) {
        // Other fetches may only go to the app itself (chunks, HMR); anything else is blocked.
        if (isFetch(request) && url.origin !== APP_ORIGIN) return route.abort()
        return route.continue()
    }

    const postData = request.postData()
    const response = await route.fetch({
        postData: postData ? anonymizer.restoreReal(postData) : undefined,
        url: anonymizer.restoreReal(request.url()),
    })
    const contentType = response.headers()['content-type'] ?? ''
    if (contentType.startsWith('image/')) return fulfillPlaceholderImage(route)
    const raw = await response.body()
    if (raw.length === 0) return route.fulfill({ response })
    // Fail closed: text, CSV, RSC or unparsable bodies can't be anonymised.
    if (!contentType.includes('json')) return blockResponse(route, request, `${contentType} ${url.pathname}`)
    let body
    try {
        body = JSON.parse(raw.toString('utf8'))
    } catch {
        return blockResponse(route, request, `unparsable JSON ${url.pathname}`)
    }
    const json = VOCABULARY_ENDPOINT.test(url.pathname)
        ? anonymizer.keepAsVocabulary(body)
        : anonymizer.anonymize(body, '', contextOf(url))
    return route.fulfill({ json, response })
}

// UI labels: string literals and JSX text of the app source (tests and mocks excluded). They are
// stripped from the page text before the leak check, so a real value that only appears inside
// a label ("CS" in "CS Zone") is not reported.
const SOURCE_FILE = /\.(ts|tsx)$/
const SKIPPED_SOURCE = /(__tests__|__mocks__|\.spec\.|\.test\.|mock)/i
const LITERAL = /'([^'\n\\{}]{2,80})'|"([^"\n\\{}]{2,80})"|>([^<>{}\n]{2,80})</g

async function sourceFiles(dir) {
    const entries = await readdir(dir, { withFileTypes: true })
    const nested = await Promise.all(
        entries.map(entry => {
            const full = path.join(dir, entry.name)
            if (entry.isDirectory()) return SKIPPED_SOURCE.test(entry.name) ? [] : sourceFiles(full)
            return SOURCE_FILE.test(entry.name) && !SKIPPED_SOURCE.test(entry.name) ? [full] : []
        }),
    )
    return nested.flat()
}

let uiLabelsPromise
const uiLabels = () =>
    (uiLabelsPromise ??= sourceFiles(path.join(ROOT, 'src')).then(async files => {
        const labels = new Set()
        for (const file of files) {
            const text = await readFile(file, 'utf8')
            for (const match of text.matchAll(LITERAL)) {
                const label = (match[1] ?? match[2] ?? match[3]).trim()
                if (/\p{L}/u.test(label) && !/^[\w-]+\.[\w.-]+$/.test(label)) labels.add(label)
            }
        }
        return [...labels]
    }))

// Fails the shot when any real value (or a non-example.com email) is rendered.
async function assertNoLeaks(page) {
    const blocked = blockedResponses.get(page) ?? []
    if (blocked.length) throw new Error(`BLOCKED non-JSON data response(s): ${blocked.join(', ')}`)
    const text = await page.evaluate(() =>
        [
            document.body.innerText,
            ...[...document.querySelectorAll('input, textarea')].map(input => input.value),
            ...[...document.querySelectorAll('[title], [aria-label], img[alt]')].map(element =>
                [element.getAttribute('title'), element.getAttribute('aria-label'), element.getAttribute('alt')].join(' '),
            ),
        ].join('\n'),
    )
    if (text.trim().length < 40) throw new Error('page is (almost) blank — the app probably crashed')
    const leaks = findLeaks(text, anonymizer.originals, {
        fakes: anonymizer.fakeToReal.keys(),
        uiLabels: await uiLabels(),
        vocabulary: anonymizer.vocabulary,
    })
    if (leaks.length && process.env.DOCS_DEBUG_LEAKS) {
        console.error('    leaks:', leaks)
        leaks.forEach(leak => {
            const index = text.indexOf(leak)
            console.error('    …', JSON.stringify(text.slice(Math.max(0, index - 60), index + 60)))
        })
    }
    if (leaks.length) {
        throw new Error(`LEAK: ${leaks.length} real value(s) rendered, PNG not written (e.g. "${leaks[0].slice(0, 3)}…")`)
    }
}

const fail = (message, code = 1) => {
    console.error(`\n✖ ${message}`)
    process.exit(code)
}

const sessionExpiredMessage = () =>
    `Session expired or missing. Log in again:\n  node ${path.relative(process.cwd(), path.join(HERE, 'login.mjs'))}`

async function hasValidSession(context) {
    const response = await context.request.get(`${BASE_URL}/api/auth/session`)
    if (!response.ok()) return false
    const session = await response.json().catch(() => ({}))
    return Boolean(session?.user)
}

// Waits until the network is quiet and no skeleton / loading placeholder is on screen.
async function settle(page) {
    await page.waitForLoadState('networkidle', { timeout: SETTLE_TIMEOUT_MS }).catch(() => {})
    await page
        .waitForFunction(
            () =>
                !document.querySelector(
                    '[data-slot="skeleton"], .animate-pulse, [aria-busy="true"]',
                ),
            undefined,
            { timeout: SETTLE_TIMEOUT_MS },
        )
        .catch(() => console.warn('  ⚠ skeletons still visible after timeout'))
    await page.waitForTimeout(300)
}

async function assertLoggedIn(page) {
    if (new URL(page.url()).pathname === '/') throw new SessionExpiredError()
}

// Calls the PANDA API directly with the session's token (used to find suitable demo data).
async function apiGet(context, apiPath, query = {}) {
    const session = await (await context.request.get(`${BASE_URL}/api/auth/session`)).json()
    const url = new URL(`${API_URL}${apiPath}`)
    Object.entries(query).forEach(([key, value]) =>
        url.searchParams.set(key, typeof value === 'string' ? value : JSON.stringify(value)),
    )
    const response = await context.request.get(url.toString(), {
        headers: { Authorization: `Bearer ${session?.user?.apiAccessToken}` },
    })
    if (!response.ok()) throw new Error(`GET ${apiPath} → ${response.status()}`)
    return response.json()
}

let targetsPromise
const helpers = (page, context, findTargets) => ({
    api: (apiPath, query) => apiGet(context, apiPath, query),
    // Demo data discovered once per run (see findTargets in shots.mjs).
    targets: () => (targetsPromise ??= findTargets({ api: (p, q) => apiGet(context, p, q) })),
    // The fake a real system name is shown as (to type it into a search field).
    fakeName: realName => anonymizer.anonymize({ name: realName }).name,
    settle: () => settle(page),
    // Visible element by data-testid (layouts render some test ids twice: desktop + mobile).
    byTestId: testId => page.getByTestId(testId).filter({ visible: true }).first(),
    rightClick: async locator => {
        await locator.click({ button: 'right' })
        await page.waitForTimeout(250)
    },
    goto: async url => {
        await page.goto(new URL(url, BASE_URL).toString())
        await assertLoggedIn(page)
        await settle(page)
    },
})

async function boundingBoxOf(page, selector) {
    const locator = page.locator(selector).filter({ visible: true }).first()
    await locator.waitFor({ state: 'visible', timeout: SETTLE_TIMEOUT_MS })
    const box = await locator.boundingBox()
    if (!box) throw new Error(`clip "${selector}" has no bounding box`)
    return box
}

// `clip` is a selector or a list of selectors; the shot covers their union plus padding.
async function screenshotClip(page, shot) {
    const padding = shot.padding ?? 12
    const selectors = Array.isArray(shot.clip) ? shot.clip : [shot.clip]
    const boxes = await Promise.all(selectors.map(selector => boundingBoxOf(page, selector)))
    const viewport = page.viewportSize() ?? VIEWPORT
    const left = Math.max(0, Math.min(...boxes.map(box => box.x)) - padding)
    const top = Math.max(0, Math.min(...boxes.map(box => box.y)) - padding)
    const right = Math.min(viewport.width, Math.max(...boxes.map(box => box.x + box.width)) + padding)
    const bottom = Math.min(
        viewport.height,
        Math.max(...boxes.map(box => box.y + box.height)) + padding,
    )
    return { height: bottom - top, width: right - left, x: left, y: top }
}

async function captureShot(context, shot) {
    const page = await context.newPage()
    try {
        // Each shot starts from clean local storage (e.g. no tree nodes expanded by earlier shots).
        await page.addInitScript(() => {
            if (sessionStorage.getItem('docs-screenshots')) return
            localStorage.clear()
            sessionStorage.setItem('docs-screenshots', '1')
        })
        await page.addInitScript(css => {
            const inject = () => {
                const style = document.createElement('style')
                style.dataset.docsScreenshots = ''
                style.textContent = css
                document.head.appendChild(style)
            }
            if (document.head) inject()
            else document.addEventListener('DOMContentLoaded', inject)
        }, shot.showToasts ? STABILIZE_CSS : STABILIZE_CSS + HIDE_TOASTS_CSS)
        const h = helpers(page, context, findTargets)
        const url = typeof shot.url === 'function' ? shot.url(await h.targets()) : shot.url
        await h.goto(url)
        if (shot.steps) await shot.steps(page, h)
        await settle(page)
        if (!shot.keepPointer) await page.mouse.move(0, 0).catch(() => {})
        await assertNoLeaks(page)

        const file = path.join(USER_GUIDE, shot.file)
        await mkdir(path.dirname(file), { recursive: true })
        const clip = shot.clip ? await screenshotClip(page, shot) : undefined
        await page.screenshot({ clip, path: file })
        console.log(`  ✔ ${shot.id} → docs/user-guide/${shot.file}`)
    } finally {
        await page.close()
    }
}

function selectShots() {
    const unknown = [...ONLY].filter(id => !SHOTS.some(shot => shot.id === id))
    if (unknown.length) fail(`Unknown shot id(s): ${unknown.join(', ')} (see --list)`)
    return SHOTS.filter(
        shot =>
            (ONLY.size === 0 || ONLY.has(shot.id)) &&
            (MODULES.size === 0 || MODULES.has(shot.file.split('/')[0])),
    )
}

async function main() {
    if (args.includes('--list')) {
        SHOTS.forEach(shot => console.log(`${shot.id.padEnd(40)} ${shot.file}`))
        return
    }
    await access(STATE_PATH).catch(() => fail(sessionExpiredMessage(), EXIT_SESSION_EXPIRED))

    const shots = selectShots()
    const browser = await chromium.launch({ headless: !args.includes('--headed') })
    const context = await browser.newContext({
        deviceScaleFactor: SCALE,
        reducedMotion: 'reduce',
        storageState: STATE_PATH,
        viewport: VIEWPORT,
    })
    await context.route('**/*', anonymizeRoute)

    const failures = []
    try {
        if (!(await hasValidSession(context))) throw new SessionExpiredError()
        console.log(`Capturing ${shots.length} shot(s) from ${BASE_URL} at ${SCALE}x`)
        for (const shot of shots) {
            try {
                await captureShot(context, shot)
            } catch (error) {
                if (error instanceof SessionExpiredError) throw error
                failures.push(shot.id)
                console.error(`  ✖ ${shot.id}: ${error.message.split('\n')[0]}`)
            }
        }
    } catch (error) {
        await browser.close()
        if (error instanceof SessionExpiredError) fail(sessionExpiredMessage(), EXIT_SESSION_EXPIRED)
        throw error
    }
    await browser.close()
    if (failures.length) fail(`${failures.length} shot(s) failed: ${failures.join(', ')}`)
}

main().catch(error => fail(error.stack ?? String(error)))
