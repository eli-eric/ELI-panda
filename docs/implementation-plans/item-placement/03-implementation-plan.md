# Physical item placement — implementation plan

Inputs: `01-analysis.md`, `02-ux-flow.md`. Work TDD; one PR per phase per repo; review agent on every PR; no merge without approval.

## Phase 0 — Stock/Trash containers (API + FE admin)

**API**
- Model: `(:Facility)-[:HAS_DEFAULT_SYSTEM {purpose: 'STOCK'|'TRASH'}]->(:System)` (same facility, not deleted).
- `GET /v1/facility/default-systems` → `{ stock: SystemRef|null, trash: SystemRef|null }` (systems-view).
- `PUT /v1/facility/default-systems` `{ stock: {uid}|null, trash: {uid}|null }` (admin); audit on the facility; 400 on wrong facility/deleted.
- Integration tests. No data migration required (unset = feature disabled with hint).

**FE**
- Administration → new section "Item containers": pick Stock and Trash system (shared system picker), save.

## Phase 1 — Placement API (eli-panda-api)

1. **Integrity report** (read-only query, run manually by the user before go-live): systems with >1 item, items with >1 holder, items in deleted systems, systems without facility, phantom `IS_SPARE_FOR` from empty systems. Fix script delivered as a separate manual Cypher (user runs it; not an API migration).
2. **`GET /v1/physical-items`** — facility-scoped search: `search` (EUN, serial, catalogue number, name), `spareFor={systemUid}`, `inSystem={uid}` (e.g. stock container), pagination. Row: item, catalogue item, usage, condition, holder `{uid, name, code, parentPath}`.
3. **`POST /v1/physical-item/{itemUid}/placement[?dryRun=true]`** — single command:
   - `source {systemUid, lastUpdateTime, afterMove: KEEP|DELETE}`
   - `destination {systemUid, lastUpdateTime} | {newSystem {parentUid, name, systemLevel, location}} | {container: STOCK|TRASH}`
   - `item {itemUsage, conditionStatus}` (optional)
   - `displaced {expectedItemUid, to: SWAP|STOCK|TRASH|SYSTEM, systemUid?, lastUpdateTime?, item {…}}` — required iff destination occupied
   - one write tx: sorted `_patchLock` on all touched systems, in-tx occupancy re-check (`apoc.util.validate`), token check + bump, `ChangeEntry` audit (`physicalItem` field) + `outsideResponsibility` per system, INSERT audit for new systems (create rules/inheritance from parent only), `WAS_MOVED_*` with `operation` + `operationId`, release `IS_SPARE_FOR` of an emptied spare system with relationship audit + scoped spare recalculation, optional source soft delete (409 `HAS_CHILDREN`).
   - **System-level history of item moves**: every touched system gets a `WAS_UPDATED_BY` entry with a `physicalItem` ChangeEntry that names the item (uid, EUN, catalogue name) **and the counterpart system** (`{uid, name, systemCode}`) — "item X moved in from System A" on the destination, "item X moved out to System B" on the source, likewise for the displaced item and Stock/Trash containers. All entries of one command share `operationId`. No separate item-history endpoint in v1.
   - never modifies an existing destination system.
   - `dryRun`: same plan, no writes, returns the plan (moves, created/deleted systems, released spare links, field changes, systems outside responsibility).
   - errors: 400 validation, 404 not found / other facility, 409 `STALE` | `ITEM_MOVED` | `DESTINATION_OCCUPIED` | `HAS_CHILDREN`, 422 container not configured.
4. Integration tests for every scenario in `02-ux-flow.md` (move to existing/new/stock/trash, swap, replace from spare/stock/all, add, delete source, conflicts, dryRun parity).
5. Swagger regenerated. Old endpoints (`/physical-item/move`, `/replace`, `/system/:uid/assign-spare`) stay until Phase 3.

6. **Containers in placement**: Stock/Trash destinations create a per-item subsystem under the container; emptied container subsystems are auto soft-deleted; containers protected (no direct item, no delete while configured → 409 on `DELETE /system/:uid`).
7. **Orders guard** (`orders-service`): order-line placement returns 409 when the target system already holds an item or is a container.
8. Presets are FE-only; API applies whatever `item` fields are sent.

## Phase 2 — Placement UI (ELI-panda)

- `src/modules/shared/system/item-placement/`:
  - `PlacementDialog` (Form Wizard V3, 2 steps: Options → Review), modes `move | replace | add`.
  - `ItemPicker` (tabs Spares / Stock / All, server search via `GET /physical-items`).
  - `SystemTargetPicker` — one shared picker (valid targets only, occupied marked), replaces the 5 legacy pickers for this flow.
  - `DestinationOptions`, `DisplacedOptions`, `SourceAfterOptions`, item fields with Stock/Trash presets.
  - `ReviewStep` rendered from `dryRun`.
  - `usePlacement` mutation: soft-lock confirm (one confirm for all touched systems), tokens from cache, `toast.promise`, 409 handling, invalidation (tree, leaves, leaves count, detail of all touched systems, history, spare queries).
- History feed (`shared/system/system-detail/history`): render placement entries as "Item EUN … (catalogue name) moved in from <System A>" / "moved out to <System B>" with links to the counterpart system in the Explorer (and to the Stock/Trash container); filter type "Item moves".
- Entry points: Explorer `ActionsDropdown` (Move / Replace / Add by item presence, role + soft lock), Spare Parts tab "Use" → Replace with pre-selected spare item.
- Behind feature flag `enableItemPlacementV2` (dev/test on, prod off until verified); old wizards remain reachable while the flag is off. Spare assignment enabled in prod together with the flag.
- Item picker: hides undelivered items by default (toggle), marks items in Trash (All tab only).
- Tree/detail badge for Stock/Trash containers.
- Tests: unit (pickers, options logic, presets, payload builder, 409 flows), integration of the dialog with mocked API, e2e happy paths (move to stock, replace with spare, add from stock).
- Docs: rewrite `managing-physical-items.md` + `managing-spare-parts.md`, technical page, screenshots via `yarn docs:screenshots` (new shots).

## Phase 3 — Cleanup

- FE: remove the flag; delete `shared/form/itemMoving`, `shared/form/itemAssign`, `shared/system/use-spare` wizard, legacy wizard store, unused hooks/tests.
- API: remove `/physical-item/move`, `/physical-item/replace`, `/system/:uid/assign-spare`, hard-coded unassigned uid, `SetMissingFacilityToSystems` call path; lock GraphQL `Item` with `@mutation(operations: [])` (FE schema) and delete the unlinked legacy `/system` page (rest of `systemItem` stays for now).
- Fix remaining docs mismatches listed in `01-analysis.md`.

## Order of delivery

Phase 0 API → Phase 0 FE → Phase 1 API (deploy to dev) → Phase 2 FE → integrity report run on dev/test/prod → release → Phase 3.

## Risks

- Data integrity issues on prod (double holders) → integrity report first, fix manually before go-live.
- Spare coverage semantics change (auto-release of emptied spare systems) → visible in catalogue statistics and coverage.
- Soft lock across several systems: **one confirm** in Review listing every system outside the user's responsibility (agreed).
- Old endpoints live in parallel during rollout — avoid mixing in the UI.
