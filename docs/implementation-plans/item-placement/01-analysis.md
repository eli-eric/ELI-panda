# Physical item placement — current-state analysis

Scope: every flow that moves, assigns, replaces or disposes a physical item (FE wizards + Go REST + GraphQL).
Status: analysis only (2026-12-04). Next: UX redesign → consultation → implementation plan.

## 1. Data model (verified against `eli-panda-api/db/schema-simple.json`)

- `System -[:CONTAINS_ITEM]-> Item` — the only placement edge. One item per system / one holder per item is a **convention, not enforced** (no constraint, no in-tx guard).
- `Item`: `eun`, `serialNumber` (+ legacy typo `serialNUmber`), `notes`, `price`, `currency`, `lastUpdateTime`, `deleted`; `IS_BASED_ON` CatalogueItem, `HAS_ITEM_USAGE` ItemUsage, `HAS_CONDITION_STATUS` **ItemCondition**, `HAS_FILE_LINK`, `IS_SERVICED_BY`.
- **Items have no location** — location belongs to the holder System.
- No `OrderLine` node: an order line is the edge `Order -[:HAS_ORDER_LINE {price, isDelivered, …}]-> Item`. Items are created **only by orders** (at order save, not at delivery).
- States are conventions, none first-class:

| State | Graph meaning |
|---|---|
| In a system | live `System -[:CONTAINS_ITEM]->` |
| Unplaced | no `CONTAINS_ITEM` (order line without system) — **nothing can place it later** |
| Limbo | holder `deleted=true` → invisible |
| Stock | usage `stock-item` (only assign-spare writes it) |
| Spare | holder System has outgoing `IS_SPARE_FOR` (coverage = 1/outdegree) |
| Trash | holder at/under a `TRASH`-level system; spare flow uses a **hard-coded system uid** `c6a8e743-…` |

- History: `Item -[:WAS_MOVED_TO|WAS_MOVED_FROM]-> System` (edge names semantically inverted; reader compensates). New-style audit `WAS_UPDATED_BY {changes, outsideResponsibility}` only via PATCH physical-item.

## 2. Flows today

| Flow | Entry point | Steps | Backend |
|---|---|---|---|
| **Move Item** (`shared/form/itemMoving`, legacy wizard store) | Explorer ⋮ Actions (system has item) | Choose path (new system / destination) → pick system (tree) → details (name, location, usage, condition) → [Exchange: pick parent for old item] → Summary (+ "DELETE SOURCE SYSTEM?") | `POST /physical-item/move` or `/physical-item/replace` |
| **Assign Item** (`shared/form/itemAssign`) | Explorer ⋮ Actions (system empty) | pick a *system that holds an item* → Summary | `POST /physical-item/move` |
| **Use spare** (`shared/system/use-spare`, Form Wizard V3) | Spare Parts tab → Use (flag **off in prod**) | condition + location (+ auto "trash" / pick parent) | `POST /system/:uid/assign-spare` |
| **Order line placement** (`orderItem`) | order line wizard step 3 | required parent; per unit new/existing empty system; frozen after save | order create/update payload |
| System move (`/systems/moving`, multi-move) | items travel with systems | — | GraphQL `moveSystem` (+ `updateSystems`), REST `/systems/move` |

### Scenario coverage

| Scenario | Today |
|---|---|
| Empty system ← item from another system | Assign: must know the *system* holding it; can't set usage/condition; full page reload |
| Empty system ← unplaced / stock item | **impossible** (pickers list systems only) |
| Move A → empty B | 5 steps; **B is silently renamed, re-levelled, re-typed, gets A's responsible/team** |
| Move to new system under P | works; no location/zone/code inherited; picking P that holds an item silently flips to Exchange |
| Replace (B has item) | old item always goes to a **new system** under a chosen parent; name/location/usage/condition entered by user are **ignored**; BE bug → incoming item history not written, FE gets empty uid (no redirect) |
| Old item → stock / trash / existing empty system | no option (only spare flow, hard-coded target) |
| Swap two installed items | not possible |
| Unassign item from system | not possible |
| Multiple items at once | not possible |
| Spare replaces broken item | prod-disabled; old item goes into the spare's system; all spare links dropped; empty former spare marked `status='deleted'` but stays in tree |

## 3. Problems

### Backend (convention gaps)

| Endpoint | Token check | Token bump | Audit w/ changes | outsideResponsibility | Facility check | Single tx |
|---|---|---|---|---|---|---|
| move | ✗ | dest only | ✗ | ✗ | ✗ | ✗ (2 tx) |
| replace | ✗ | new sys only | INSERT only | ✗ | partial | ✗ |
| assign-spare | ✗ | ✗ | no changes | ✗ | ✗ | reads outside, global recalc outside |
| order placement | ✗ | ✗ | ✗ | ✗ | pre-check | ✓ |
| PATCH physical-item (reference) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |

- Occupancy pre-checks outside the tx → a system can end up with 2 items / an item with 2 holders.
- `SetMissingFacilityToSystems` global scan after move.
- Moving the item out of a spare system leaves `IS_SPARE_FOR` → phantom coverage.
- `orders-edit` can place items into systems without `systems-edit` / soft lock.
- GraphQL `Item` mutations exposed to any authenticated user; `itemOriginated` / `systemMovedFrom` resolvers without role check (legacy, no live UI).
- Order-line delete `DETACH DELETE`s a placed item with its history.

### Frontend

- Too many steps; forced binary first step; hidden mode switching on row click.
- Item search is system-centric (must know the holder system); no EUN/serial/catalogue filter.
- Filters broken in Assign step 1 and Exchange step (wrong default `tableId`).
- Stale wizard state across opens (`moveType` not reset) → wrong step can render under wrong title.
- Step-1 "Close" doesn't close; `setFormData` wipes earlier input.
- 5 near-identical system pickers with 3 different filter components.
- No self/descendant guard; non-selectable rows look clickable.
- Inconsistent finish: Move redirects, Assign full page reload (toast lost), Spare stays + invalidates; plain toasts, raw error bodies; detail/leaves/history caches not invalidated.
- No soft-lock confirm, no `lastUpdateTime` on any placement call.
- Docs disagree with code in ~15 places (managing-physical-items, managing-spare-parts, orders delivery).

## 4. Backend direction (proposal from the analysis — to be validated with the UX)

One command endpoint instead of move/replace/assign-spare:

`POST /v1/physical-item/{itemUid}/placement[?dryRun=true]`
- `source` (expected holder or null), `destination` (existing system **or** `newSystem` under a parent, omitted = unplace), optional `item` field changes, `displaced` (required iff destination occupied: `SWAP | SYSTEM | NEW_SYSTEM | UNPLACED | STOCK | TRASH`), spare release.
- One tx: sorted locks, in-tx occupancy re-check, token check + bump on every touched system, ChangeEntry audit + `outsideResponsibility`, scoped spare recalculation, INSERT audit for new systems, item move history with `operation`/`operationId`.
- **Never** silently rename/re-level/re-type an existing destination.
- `dryRun` lets the wizard summary show exactly what will happen.
- 409 codes: `STALE`, `ITEM_MOVED`, `DESTINATION_OCCUPIED`, `HAS_CHILDREN`.

Plus read endpoints:
- `GET /v1/physical-items?placement=UNPLACED|STOCK|SPARE|PLACED|ANY&catalogueItemUid=&search=` — item-centric picker.
- `GET /v1/physical-item/{uid}/history` — item timeline across holder systems.

Needs a migration for `STOCK`/`TRASH` targets (per-facility default containers instead of the hard-coded uid) and an integrity cleanup (double holders, items in deleted systems, `status` props, phantom spare edges) before in-tx guards are enabled.

## 5. Open product questions

1. What do *stock* and *trash* mean for the user — a place (container system) or a status (usage/condition)?
2. May an item exist **unplaced** (in "stock" without a system)?
3. Should placing an item into an existing system ever change that system (name/level/type/responsible)? (Today it always does.)
4. Should `orders-edit` alone be allowed to place items into systems?
5. Should undelivered order-line items be placeable/movable?
6. Is "use spare" a separate action or just "replace with an item from the spare's system"?
7. Is the spare feature going to production (currently flagged off)?

## 6. Product decisions (2026-12-04)

1. **Stock and Trash are places** — each facility gets default container systems (Stock, Trash); items physically move there.
2. **An item never exists without a system** (no unplaced state; "unplace" = move to Stock).
3. **Placing an item never changes an existing destination system** (name, level, type, responsible stay). Copying from the source only applies to newly created systems.
4. **"Use spare" is part of Replace** — the spare's system is just a pre-selected source, not a separate flow.
