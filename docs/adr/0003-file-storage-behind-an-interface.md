# ADR 0003 — Keep file storage behind a FileStorage interface, chosen per environment

- **Status**: Accepted
- **Date**: 2026-12-07
- **Deciders**: PANDA team
- **Related**: [File storage](../technical/file-storage.md), ELIPANDA-509 (MinIO → Azure Blob), ELIPANDA-508 (Neo4j 5.26)

## Context

Every handler in `src/server/files` called the `minio` client directly. Moving PANDA to Azure means moving files to Azure Blob Storage, environment by environment, with a way back. The two backends differ in ways the old code silently relied on: MinIO treats `/system/a` and `system/a` as one object while Azure Blob stores two blobs, and Azure rejects metadata keys such as `content-type` and non-ASCII metadata values that MinIO accepts.

## Decision

All storage access goes through the `FileStorage` interface (`src/server/storage/file-storage.ts`), obtained from `getFileStorage()`. Two adapters implement it, MinIO and Azure Blob, and `STORAGE_PROVIDER` selects one per environment. Each adapter normalises keys and makes metadata header-safe, so callers can never depend on one backend's leniency.

## Consequences

- **Positive** — switching an environment is a configuration change with an instant rollback. One contract test suite runs against MinIO, Azurite and an in-memory adapter, and handler tests no longer need to mock an SDK. The migration script is written against the same interface.
- **Negative** — features that exist on only one backend (SAS URLs, S3 presigned URLs, server-side copy under managed identity) need an interface change or stay unused.
- **Neutral / follow-ups** — remove the MinIO adapter once production has run on Azure Blob. Do not import `minio` or `@azure/storage-blob` outside `src/server/storage`.

## Alternatives considered

**Replace the MinIO calls with Azure Blob calls in place.** Smaller diff, but a big-bang switch with no rollback, no way to run environments on different stores during the migration, and the leading-slash keys would have broken every existing file.

**Stay on the S3 API in front of Azure** (an S3-compatible gateway). No code change, but Azure Blob has no S3 API of its own, so it means running and securing a third-party gateway (MinIO removed its own Azure gateway mode in 2022). Native Azure Blob also gives managed-identity auth without stored keys.
