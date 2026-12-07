/**
 * Read-only web UI for the Azure Blob file storage, meant for the local Azurite (ELIPANDA-509).
 *
 *   yarn storage:browse                                   # Azurite, container panda-dev
 *   yarn storage:browse --container panda-files --port 10091
 *
 * Without AZURE_STORAGE_CONNECTION_STRING or AZURE_STORAGE_ACCOUNT_URL it connects to Azurite
 * (UseDevelopmentStorage=true). It goes through the FileStorage interface like the app, serves
 * GET requests only, and listens on 127.0.0.1. File names are the decoded `name` metadata, as the
 * files API returns them.
 */
/* eslint-disable no-console -- a CLI: stdout is its interface */
import type { IncomingMessage, ServerResponse } from 'node:http'
import { createServer } from 'node:http'
import { parseArgs } from 'node:util'

import type { FileStorage, StoredObject } from '../../src/server/storage'
import { createAzureBlobFileStorage } from '../../src/server/storage'
import type { Env } from '../../src/server/storage/storage-config'
import { readAzureBlobConfig } from '../../src/server/storage/storage-config'

const { values: args } = parseArgs({
    options: {
        'env-file': { type: 'string' },
        container: { type: 'string' },
        port: { type: 'string', default: '10090' },
        help: { type: 'boolean', default: false },
    },
})

const USAGE = 'Usage: yarn storage:browse [--env-file <path>] [--container <name>] [--port <port>]'
const CONTAINER_NAME = /^[a-z0-9](?:[a-z0-9-]{1,61}[a-z0-9])$/
/** Opened in the browser; anything else is downloaded, so a stored HTML or SVG file never runs here. */
const INLINE_TYPES = new Set([
    'image/png',
    'image/jpeg',
    'image/gif',
    'image/webp',
    'application/pdf',
    'text/plain',
    'application/json',
])

// ---- HTML with escaping by default -------------------------------------------------------------

class Html {
    constructor(readonly value: string) {}
}

const ENTITIES: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
}
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, char => ENTITIES[char])

const render = (value: unknown): string => {
    if (value instanceof Html) return value.value
    if (Array.isArray(value)) return value.map(render).join('')
    return escapeHtml(String(value ?? ''))
}

const html = (strings: TemplateStringsArray, ...values: unknown[]) =>
    new Html(
        strings.reduce(
            (out, part, index) => out + part + (index < values.length ? render(values[index]) : ''),
            '',
        ),
    )

// ---- Storage --------------------------------------------------------------------------------

const storageEnv = (container: string): Env => ({
    ...process.env,
    AZURE_STORAGE_CONNECTION_STRING:
        process.env.AZURE_STORAGE_CONNECTION_STRING ||
        (process.env.AZURE_STORAGE_ACCOUNT_URL ? undefined : 'UseDevelopmentStorage=true'),
    AZURE_STORAGE_CONTAINER_NAME: container,
})

const storages = new Map<string, FileStorage>()
const storageFor = (container: string) => {
    if (!storages.has(container)) {
        storages.set(
            container,
            createAzureBlobFileStorage(readAzureBlobConfig(storageEnv(container))),
        )
    }
    return storages.get(container) as FileStorage
}

interface Folder {
    name: string
    count: number
    size: number
}

/** Splits a recursive listing into the folders and files directly under `prefix`. */
const groupByLevel = (objects: StoredObject[], prefix: string) => {
    const folders = new Map<string, Folder>()
    const files: StoredObject[] = []
    for (const object of objects) {
        const rest = object.key.slice(prefix.length)
        const slash = rest.indexOf('/')
        if (slash === -1) {
            files.push(object)
            continue
        }
        const name = rest.slice(0, slash)
        const folder = folders.get(name) ?? { name, count: 0, size: 0 }
        folder.count += 1
        folder.size += object.size
        folders.set(name, folder)
    }
    return {
        folders: [...folders.values()].sort((a, b) => a.name.localeCompare(b.name)),
        files: files.sort((a, b) => a.key.localeCompare(b.key)),
    }
}

// ---- Formatting -----------------------------------------------------------------------------

const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KiB`
    return `${(bytes / 1024 / 1024).toFixed(1)} MiB`
}

const formatDate = (date: Date) => date.toISOString().slice(0, 19).replace('T', ' ')

const lastSegment = (key: string) => key.slice(key.lastIndexOf('/') + 1)

const displayName = (object: StoredObject) => {
    const name = object.metadata.name
    if (!name) return lastSegment(object.key)
    try {
        return decodeURIComponent(name)
    } catch {
        return name
    }
}

const normalizePrefix = (prefix: string) => {
    const trimmed = prefix.replace(/^\/+/, '')
    return trimmed === '' || trimmed.endsWith('/') ? trimmed : `${trimmed}/`
}

const listUrl = (container: string, prefix: string) =>
    `/?${new URLSearchParams({ container, prefix })}`
const blobUrl = (container: string, key: string, download = false) =>
    `/blob?${new URLSearchParams({ container, key, ...(download ? { download: '1' } : {}) })}`

// ---- Pages ----------------------------------------------------------------------------------

const STYLE = `
body { font: 14px/1.4 system-ui, sans-serif; margin: 24px; color: #1f2328; }
h1 { font-size: 18px; margin: 0 0 12px; } h1 small { color: #59636e; font-weight: normal; }
form { margin: 0 0 12px; } input { font: inherit; padding: 2px 6px; }
nav { margin: 0 0 12px; font-family: ui-monospace, monospace; }
table { border-collapse: collapse; width: 100%; }
th, td { text-align: left; padding: 6px 10px; border-bottom: 1px solid #d1d9e0; vertical-align: middle; }
th { background: #f6f8fa; font-weight: 600; }
td.num { text-align: right; white-space: nowrap; } td.key { font-family: ui-monospace, monospace; font-size: 12px; }
td.preview { width: 56px; } td.preview img { max-width: 48px; max-height: 48px; display: block; }
.muted { color: #59636e; } .error { color: #d1242f; }
`

const page = (title: string, body: Html) =>
    html`<!DOCTYPE html>
        <html lang="en">
            <head>
                <meta charset="utf-8" />
                <title>${title}</title>
                <style>
                    ${new Html(STYLE)}
                </style>
            </head>
            <body>
                ${body}
            </body>
        </html>`.value

const header = (storage: FileStorage) =>
    html`<h1>
            PANDA file storage
            <small>read only · Azure Blob · container ${storage.container}</small>
        </h1>
        <form method="get" action="/">
            Container <input name="container" value="${storage.container}" size="24" />
            <input type="hidden" name="prefix" value="" /> <button>Open</button>
        </form>`

const breadcrumbs = (container: string, prefix: string) => {
    const parts = prefix.split('/').filter(Boolean)
    const links = parts.map(
        (part, index) =>
            html` /
                <a href="${listUrl(container, `${parts.slice(0, index + 1).join('/')}/`)}"
                    >${part}</a
                >`,
    )
    return html`<nav><a href="${listUrl(container, '')}">${container}</a>${links}</nav>`
}

const folderRow = (container: string, prefix: string, folder: Folder) =>
    html`<tr>
        <td class="preview">📁</td>
        <td class="key">
            <a href="${listUrl(container, `${prefix}${folder.name}/`)}">${folder.name}/</a>
        </td>
        <td class="muted">${folder.count} file${folder.count === 1 ? '' : 's'}</td>
        <td></td>
        <td class="num">${formatBytes(folder.size)}</td>
        <td></td>
        <td></td>
        <td></td>
    </tr>`

const fileRow = (container: string, object: StoredObject) => {
    const preview = object.contentType.startsWith('image/') && INLINE_TYPES.has(object.contentType)
    return html`<tr>
        <td class="preview">
            ${preview ? html`<img src="${blobUrl(container, object.key)}" alt="" loading="lazy" />` : ''}
        </td>
        <td class="key">${lastSegment(object.key)}</td>
        <td>${displayName(object)}</td>
        <td class="muted">${object.contentType}</td>
        <td class="num">${formatBytes(object.size)}</td>
        <td class="num muted">${formatDate(object.lastModified)}</td>
        <td class="muted">${object.metadata.tags ?? ''}</td>
        <td class="num">
            <a href="${blobUrl(container, object.key)}" target="_blank" rel="noopener">open</a> ·
            <a href="${blobUrl(container, object.key, true)}">download</a>
        </td>
    </tr>`
}

const listingPage = async (storage: FileStorage, prefix: string) => {
    const container = storage.container
    if (!(await storage.containerExists())) {
        return page(
            container,
            html`${header(storage)}
                <p class="error">Container "${container}" does not exist.</p>`,
        )
    }
    const objects = await storage.list(prefix)
    const { folders, files } = groupByLevel(objects, prefix)
    const totalSize = objects.reduce((sum, object) => sum + object.size, 0)
    return page(
        `${container}/${prefix}`,
        html`${header(storage)}${breadcrumbs(container, prefix)}
            <p class="muted">
                ${folders.length} folders · ${files.length} files here · ${objects.length} files and
                ${formatBytes(totalSize)} in total below
            </p>
            <table>
                <thead>
                    <tr>
                        <th></th>
                        <th>Key</th>
                        <th>Name</th>
                        <th>Type</th>
                        <th>Size</th>
                        <th>Modified (UTC)</th>
                        <th>Tags</th>
                        <th></th>
                    </tr>
                </thead>
                <tbody>
                    ${folders.map(folder => folderRow(container, prefix, folder))}${files.map(file => fileRow(container, file))}
                </tbody>
            </table>`,
    )
}

// ---- HTTP -----------------------------------------------------------------------------------

const sendHtml = (res: ServerResponse, status: number, body: string) => {
    res.writeHead(status, {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Security-Policy':
            "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; form-action 'self'",
        'X-Content-Type-Options': 'nosniff',
    })
    res.end(body)
}

const sendBlob = async (
    res: ServerResponse,
    storage: FileStorage,
    key: string,
    download: boolean,
) => {
    const object = await storage.stat(key)
    const stream = object && (await storage.get(key))
    if (!object || !stream)
        return sendHtml(res, 404, page('Not found', html`<p class="error">No file ${key}</p>`))
    const disposition = download || !INLINE_TYPES.has(object.contentType) ? 'attachment' : 'inline'
    res.writeHead(200, {
        'Content-Type': object.contentType,
        'Content-Length': object.size,
        'Content-Disposition': `${disposition}; filename*=UTF-8''${encodeURIComponent(displayName(object))}`,
        'X-Content-Type-Options': 'nosniff',
    })
    stream.on('error', () => res.destroy())
    stream.pipe(res)
}

const handle = async (req: IncomingMessage, res: ServerResponse, defaultContainer: string) => {
    if (req.method !== 'GET') {
        res.writeHead(405, { Allow: 'GET' })
        return res.end('Read only')
    }
    const url = new URL(req.url ?? '/', 'http://localhost')
    const container = url.searchParams.get('container') || defaultContainer
    if (!CONTAINER_NAME.test(container)) {
        return sendHtml(
            res,
            400,
            page('Bad request', html`<p class="error">Invalid container name</p>`),
        )
    }
    const storage = storageFor(container)
    if (url.pathname === '/') {
        return sendHtml(
            res,
            200,
            await listingPage(storage, normalizePrefix(url.searchParams.get('prefix') ?? '')),
        )
    }
    if (url.pathname === '/blob' && url.searchParams.get('key')) {
        return sendBlob(
            res,
            storage,
            url.searchParams.get('key') as string,
            url.searchParams.has('download'),
        )
    }
    res.writeHead(404)
    res.end()
}

const main = () => {
    if (args.help) return console.log(USAGE)
    if (args['env-file']) process.loadEnvFile(args['env-file'])
    const port = Number.parseInt(args.port, 10)
    const defaultContainer =
        args.container ?? process.env.AZURE_STORAGE_CONTAINER_NAME ?? 'panda-dev'
    if (!Number.isInteger(port) || !CONTAINER_NAME.test(defaultContainer)) {
        console.error(USAGE)
        process.exitCode = 2
        return
    }
    const server = createServer((req, res) => {
        handle(req, res, defaultContainer).catch(error => {
            console.error(error)
            if (!res.headersSent)
                sendHtml(res, 500, page('Error', html`<p class="error">${String(error)}</p>`))
            else res.destroy()
        })
    })
    server.listen(port, '127.0.0.1', () =>
        console.log(
            `Blob storage browser (read only): http://localhost:${port}/?container=${defaultContainer}`,
        ),
    )
}

main()
