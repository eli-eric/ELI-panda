# File storage

Files and images attached to catalogue items, catalogue categories, systems and orders live in object storage, behind the `FileStorage` interface in `src/server/storage`. Two adapters implement it: **MinIO** (S3, the current production store) and **Azure Blob Storage** (the target of ELIPANDA-509). Each environment picks one with `STORAGE_PROVIDER`. Why it is built this way: [ADR 0003](../adr/0003-file-storage-behind-an-interface.md).

The browser never talks to storage. Every read and write goes through the Next.js API routes, so switching provider changes no URL, no response and no UI.

## Module location

```
src/server/storage/
├── file-storage.ts               — FileStorage interface, StoredObject, FileMetadata
├── index.ts                      — getFileStorage() (per process), createFileStorage(env)
├── storage-config.ts             — env parsing (STORAGE_PROVIDER, MINIO_*, AZURE_STORAGE_*)
├── minio-file-storage.ts         — MinIO / S3 adapter (minio-js)
├── azure-blob-file-storage.ts    — Azure Blob adapter (@azure/storage-blob)
├── storage-keys.ts               — normalizeKey / normalizePrefix
├── metadata-values.ts            — header-safe metadata values
├── migration.ts                  — migrateFileStorage / verifyFileStorage (any adapter → any adapter)
├── map-with-concurrency.ts, stream-to-buffer.ts
└── testing/                      — InMemoryFileStorage, integration test backends
src/server/files/                 — files API handlers (upload, list, download, update, remove, copy, thumbnails)
scripts/storage/migrate-minio-to-azure.ts   — migration CLI (`yarn storage:migrate`)
```

## Layout

```mermaid
flowchart LR
    Browser -->|"/api/[itemType]/[itemId]/[[...files]]"| Files["src/server/files handlers"]
    Browser -->|/api/system/images/copy| Files
    Files -->|getFileStorage| Storage{{FileStorage}}
    Storage -->|STORAGE_PROVIDER=minio| Minio[(MinIO bucket)]
    Storage -->|STORAGE_PROVIDER=azure| Blob[(Azure Blob container)]
    Files -->|"thumbnail URLs (saveUrlsToNode)"| REST["PANDA API → Neo4j miniImageUrl"]
```

The Go API (`eli-panda-api`) never touches storage. It stores the relative thumbnail URLs (`/api/<itemType>/<uid>/image-small/<id>`) that the files handlers send it, so those URLs stay valid across providers.

## Object keys and metadata

| Key | Written by |
|---|---|
| `<itemType>/<uid>/<files\|image\|images>/<uuid>` | upload (`POST /api/<itemType>/<uid>/<category>`) |
| `<itemType>/<uid>/image-small/<uuid>` | thumbnail of an image upload (100 px wide PNG; WebP copied as is) |
| `order/<uid>/files/<uid>` | historical import (`eli-panda-tools/file-importer-go`) |

`itemType` is `catalogue`, `catalogue-category`, `system` or `order`. Each object carries a content type and two metadata values:

| Metadata | Value | MinIO | Azure Blob |
|---|---|---|---|
| content type | MIME type | `Content-Type` | blob property `Content-Type` |
| `name` | URI-encoded file name | `x-amz-meta-name` | metadata `name` |
| `tags` | comma-separated, each URI-encoded | `x-amz-meta-tags` | metadata `tags` |

Two rules every adapter applies, because the backends differ:

- **Keys are normalised** (`storage-keys.ts`): no leading slash, no `//`. The handlers address the same file as both `system/…` and `/system/…`. MinIO treats those as one object; Azure Blob stores `/system/…` as a separate blob, so without normalisation every existing file would 404 on Azure. List prefixes keep their trailing slash so `image/` does not match `image-small/`.
- **Metadata values are printable ASCII** (`metadata-values.ts`): values with other characters are URI-encoded. Azure rejects non-ASCII header values. The Go importer stored raw names such as `Faktura č. 1.pdf`; the files API decodes every name on read, so the name shown does not change.

## Configuration

| Variable | Provider | Purpose |
|---|---|---|
| `STORAGE_PROVIDER` | both | `minio` (default) or `azure`. Unknown values fail at first use. |
| `STORAGE_AUTO_CREATE_CONTAINER` | both | `true` creates a missing bucket/container on first use. Local setups only; elsewhere a missing container is logged as an error. |
| `MINIO_ENDPOINT`, `MINIO_PORT`, `MINIO_USE_SSL`, `MINIO_BUCKET_NAME` | minio | As before; defaults `localhost`, `9000`, `false`, `panda-files`. |
| `MINIO_ACCESS_KEY`, `MINIO_SECRET_KEY` | minio | Also accepts the `_DEV` / `_TEST` / `_PROD` fallbacks, see [Deployment & runbook](./deployment-runbook.md#minio-key-fallback). |
| `AZURE_STORAGE_CONNECTION_STRING` | azure | Shared-key connection string. `UseDevelopmentStorage=true` for Azurite. Wins over the account URL. |
| `AZURE_STORAGE_ACCOUNT_URL` | azure | `https://<account>.blob.core.windows.net`, authenticated with `DefaultAzureCredential`: the Container App's managed identity in Azure, `az login` on a laptop. Set `AZURE_CLIENT_ID` for a user-assigned identity. |
| `AZURE_STORAGE_CONTAINER_NAME` | azure | Default `panda-files`. One container per environment: `panda-dev`, `panda-test`, `panda-production`. |

The identity needs the **Storage Blob Data Contributor** role on the storage account (or the container).

## FileStorage interface

| Method | MinIO | Azure Blob |
|---|---|---|
| `put(key, body, {contentType, metadata})` | `putObject` | `uploadData`, also stores the content MD5 |
| `stat(key)` → `StoredObject \| null` | `statObject` | `getProperties` |
| `get(key)` → `Readable \| null` | `getObject` | `download` |
| `remove(key)` (missing is fine) | `removeObject` | `deleteIfExists` |
| `list(prefix)` → objects with metadata | `listObjectsV2` + `statObject` per object (16 in parallel) | `listBlobsFlat` with metadata |
| `copy(source, destination)` | server-side `copyObject` | read + write through the app |
| `setMetadata(key, metadata)` | rewrites the object (S3 metadata is immutable) | `setMetadata` |
| `containerExists()` / `createContainerIfMissing()` | `bucketExists` / `makeBucket` | `exists` / `createIfNotExists` (private) |

`StoredObject.contentMd5` is the hex MD5 when the backend knows it. MinIO derives it from the ETag, so multipart uploads have none.

## Local development

Both backends run in Docker, with no cloud access:

```bash
docker compose -f docker-compose.minio.yml up -d     # MinIO   :9000 (console :9090)
docker compose -f docker-compose.azurite.yml up -d   # Azurite :10000
```

`.env` for Azure Blob on Azurite:

```env
STORAGE_PROVIDER=azure
AZURE_STORAGE_CONNECTION_STRING=UseDevelopmentStorage=true
AZURE_STORAGE_CONTAINER_NAME=panda-files
STORAGE_AUTO_CREATE_CONTAINER=true
```

For MinIO, set `STORAGE_PROVIDER=minio` (or leave it out) with `MINIO_ENDPOINT=localhost` and the compose keys. If the SSH tunnel to the server already holds 9000/9090, start MinIO with `MINIO_PORT=19000 MINIO_CONSOLE_PORT=19090` and use the same `MINIO_PORT` in `.env`.

To look at what is stored, run `yarn storage:browse` and open http://localhost:10090 (not 10080: browsers block that port). It is a read-only web view of an Azurite container:
- **Container:** `panda-dev` by default; set another with `--container <name>` or `AZURE_STORAGE_CONTAINER_NAME`.
- **What it shows:** folders and files, with the decoded file names and image thumbnails.
- **Opening files:** images, PDFs and text open in the browser; other types download.

It reads through `FileStorage` (`scripts/storage/browse-blob-storage.ts`), serves GET requests only and listens on 127.0.0.1.

> ⚠️ Use `UseDevelopmentStorage=true` rather than pasting the Azurite account key: the key is long and easy to get subtly wrong, and Azurite then answers with an unhelpful `403 AuthorizationFailure`.

To try the migration locally, upload a few files with `STORAGE_PROVIDER=minio`, then run `yarn storage:migrate` with a `.env` that has both the `MINIO_*` and `AZURE_STORAGE_*` values (see the runbook below), and switch the app to `azure`.

## Migration from MinIO to Azure Blob

`yarn storage:migrate` copies every object from the MinIO bucket (`MINIO_*`) to the Azure container (`AZURE_STORAGE_*`) through the two adapters:

- **Dry run by default**; `--execute` writes.
- **Idempotent**: objects whose size, MD5, content type and metadata already match are skipped. A file renamed in MinIO after a pass is copied again.
- **Checked reads**: each body is checked against the MinIO size and MD5 before it is written.
- `--prune` deletes Azure objects that no longer exist in MinIO, i.e. files deleted between passes. Without it they would reappear in the UI after the switch.
- Every `--execute` run ends with a verification; `--verify` runs only that. The exit code is non-zero on any failure, difference, or object left only in Azure.
- `--prefix system/` limits a run; `--report <file>` writes the full JSON report; `--concurrency` (default 4) bounds parallel copies. Objects are held in memory one at a time per worker (uploads are at most 150 MB).

### Runbook (per environment)

1. **Infrastructure**: storage account, private container (`panda-dev` / `panda-test` / `panda-production`), managed identity of the Container App with *Storage Blob Data Contributor*.
2. **Where to run**: a machine that reaches both MinIO (on the server; the SSH tunnel in `env-example` forwards port 9000) and the storage account. On a laptop, `az login` with an account holding *Storage Blob Data Contributor* and set `AZURE_STORAGE_ACCOUNT_URL`.
3. **`.env.migration`** (never commit it):
   ```env
   MINIO_ENDPOINT=localhost
   MINIO_PORT=9000
   MINIO_BUCKET_NAME=panda-dev
   MINIO_ACCESS_KEY=…
   MINIO_SECRET_KEY=…
   AZURE_STORAGE_ACCOUNT_URL=https://<account>.blob.core.windows.net
   AZURE_STORAGE_CONTAINER_NAME=panda-dev
   ```
4. **Dry run**: `yarn storage:migrate --env-file .env.migration`. Check the object count and size.
5. **First pass** while the app still runs on MinIO: `yarn storage:migrate --env-file .env.migration --execute --report pass1.json`.
6. **Freeze uploads**: announce a short maintenance window. Nothing in the app blocks uploads.
7. **Final sync**: `yarn storage:migrate --env-file .env.migration --execute --prune --report final.json`. It must exit 0.
8. **Switch** the environment to `STORAGE_PROVIDER=azure`. Azure dev: set the repository variables `STORAGE_PROVIDER_DEV=azure` and `AZURE_DEV_STORAGE_ACCOUNT_URL`, then re-run *Build and Deploy Frontend to Azure DEV*.
9. **Smoke test**: catalogue item images, system images and *copy images*, order files, documents (upload, rename, delete). Thumbnail URLs stored in Neo4j must still load.

**Rollback**: set the provider back to `minio`. MinIO is never written by the migration, but files uploaded to Azure after the switch exist only there. `migrateFileStorage` in `migration.ts` works in either direction; the CLI only goes MinIO → Azure.

## Tests

| Spec | Covers | Backends |
|---|---|---|
| `src/server/storage/__tests__/file-storage.contract.spec.ts` | the FileStorage contract, incl. leading-slash keys and non-ASCII metadata | in-memory + configured |
| `src/server/files/__tests__/files-api.integration.spec.ts` | the files API handlers end to end, incl. existing key layout, thumbnails, copy | in-memory + configured |
| `src/server/storage/__tests__/migration.spec.ts` | dry run, copy, idempotency, rename, prune, MD5 check, legacy names | in-memory; MinIO → Azure when both configured |
| `storage-keys`, `storage-config`, `adapter-mapping`, `create-file-storage` specs | pure functions, env parsing, provider selection | — |

`yarn test` runs them against the in-memory backend only. To include real backends, start the compose files and run:

```bash
STORAGE_IT_MINIO_ENDPOINT=localhost:9000 STORAGE_IT_MINIO_ACCESS_KEY=12345678 STORAGE_IT_MINIO_SECRET_KEY=12345678 \
STORAGE_IT_AZURE_CONNECTION_STRING="UseDevelopmentStorage=true" \
yarn test:storage
```

Each run creates and deletes its own randomly named bucket/container. Point `STORAGE_IT_*` at local containers only: with the SSH tunnel up, `localhost:9000` is the **server's** MinIO.

## Maintenance recommendations

1. **Remove MinIO** (adapter, `minio` dependency, `MINIO_*` variables, compose file) once production has run on Azure Blob for a while.
2. **Test and production pipelines** (`compose-up-*-on-push.yml`, `Dockerfile`, `Dockerfile.testenv`) still configure MinIO only. Wire `STORAGE_PROVIDER` / `AZURE_STORAGE_*` when those environments move to Azure.
3. **Keep the full `node_modules` in the runtime images.** Next's standalone trace leaves out files the `minio` ESM build imports (`stream-json/src/jsonl/*`). The Dockerfiles' `yarn add sharp@…` step with `package.json` + `yarn.lock` installs the whole dependency tree and hides this; removing that step would break MinIO at runtime.

## Open questions

- Server-side copy on Azure (`beginCopyFromURL`) would avoid streaming system images through the app on *copy images*. It is not used because it has not been verified under managed-identity auth.
