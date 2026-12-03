#!/usr/bin/env node
// Opens a headed Chromium on the local app, waits for a manual login, then saves the
// session (cookies + storage) for capture.mjs.
//
// Usage: node scripts/docs-screenshots/login.mjs [--base-url http://localhost:5001]

import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { chromium } from '@playwright/test'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const STATE_PATH = path.join(HERE, '.auth', 'state.json')
const LOGIN_TIMEOUT_MS = 5 * 60 * 1000

const argValue = name => {
    const index = process.argv.indexOf(name)
    return index === -1 ? undefined : process.argv[index + 1]
}

const BASE_URL = argValue('--base-url') ?? process.env.DOCS_BASE_URL ?? 'http://localhost:5001'

const isLoginPage = url => new URL(url).pathname === '/'

async function main() {
    const browser = await chromium.launch({ headless: false })
    const context = await browser.newContext({ viewport: { height: 900, width: 1440 } })
    const page = await context.newPage()

    await page.goto(BASE_URL)
    console.log(`Log in in the opened browser window (waiting up to ${LOGIN_TIMEOUT_MS / 60000} min)…`)

    await page.waitForURL(url => !isLoginPage(url.toString()), { timeout: LOGIN_TIMEOUT_MS })
    await page.waitForLoadState('networkidle')

    await mkdir(path.dirname(STATE_PATH), { recursive: true })
    await context.storageState({ path: STATE_PATH })
    console.log(`Session saved to ${path.relative(process.cwd(), STATE_PATH)}`)

    await browser.close()
}

main().catch(error => {
    console.error(error.message)
    process.exit(1)
})
