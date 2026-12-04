# Physical item placement — UX flow (agreed 2026-12-04)

Replaces the Move Item, Assign Item and Use Spare wizards. Order-line placement is out of scope.

## Decisions

| Topic | Decision |
|---|---|
| Stock / Trash | **Places** — per-facility container systems, **configurable in administration** |
| Item without system | never allowed (taking an item out = move to Stock/Trash/other system) |
| Destination system | **never changed** (name, level, type, responsible). Copy only into a newly created system |
| Use spare | part of **Replace** (Spares tab pre-selected) |
| Entry points | Explorer detail **Actions (⋮)** + **Spare Parts tab** ("Use" → Replace with the spare pre-selected) |
| Form | **2 steps**: 1) Options, 2) Review (server `dryRun` preview) → Confirm |
| Stock/Trash item state | **pre-filled, editable**: Stock → usage *Stock Item*; Trash → condition *Damaged* |
| Empty source system | **kept by default**; "Delete system" option with confirm, only without children |
| Bulk | later (v1 = one item) |
| Spare feature flag | **enabled in production** with the new flow |

## Actions (Explorer detail ⋮)

| System state | Actions |
|---|---|
| has an item | **Move item…**, **Replace item…** |
| empty | **Add item…** |

Spare Parts tab → row action **Use** = *Replace item…* with that spare's item pre-selected (Spares tab).

## Step 1 — Options

### Move item (item leaves this system)
- **Destination**: `Existing system` · `New system under…` · `Stock` · `Trash`
  - *Existing system*: one shared system picker (search name / code / EUN of its item), only valid targets (same facility, not self, not own descendants); occupied systems marked.
  - *New system under…*: pick parent (level rules apply) + name (pre-filled from the item), level, location (pre-filled per create rules, editable).
  - *Stock / Trash*: the facility's configured container (disabled with a hint if not configured).
- **If the destination is occupied** → "Item currently in *X* goes to": `Swap (here)` · `Stock` · `Trash` · `Other system…`, plus its condition/usage.
- **Item fields**: usage, condition (pre-filled; Stock/Trash presets).
- **This system afterwards**: `Keep empty` (default) · `Delete` (confirm; disabled with reason when it has children).

### Replace item (another item comes into this system)
- **New item** picker with tabs: `Spares for this system (N)` (first, default when N>0) · `Stock` · `All items`; search by EUN / serial / catalogue number / name; each row shows where the item is now.
- **Current item goes to**: `Stock` (default) · `Trash` · `Swap (into the new item's previous system)` · `Other system…`, plus its condition/usage (presets as above).
- If the new item comes from a spare system: that system's spare links are released automatically (shown in Review).
- **The new item's previous system afterwards**: `Keep empty` (default) · `Delete`.

### Add item (empty system receives an item)
- Same **item picker** as Replace (tabs Spares / Stock / All).
- **The item's previous system afterwards**: `Keep empty` (default) · `Delete`.

## Step 2 — Review
Rendered from `POST …/placement?dryRun=true`:
- every move as a line (`EUN 2011… : System A → Vacuum Unit 07`),
- new systems that will be created, systems that will be deleted, spare links released, item field changes,
- soft-lock note for systems the user is not responsible for (one confirm covers all touched systems).
Buttons: **Back** · **Confirm** (Move / Replace / Add).

## After confirm
- `toast.promise`; 409 `STALE` / `ITEM_MOVED` / `DESTINATION_OCCUPIED` → message + refresh, stay on Review.
- User stays in the same system detail; tree, leaves, detail, history, spare tabs refresh.

## History
Each touched system's **History** tab shows the item moves: "Item EUN … moved in from *System A*" / "moved out to *System B*" (links to the counterpart system / Stock / Trash container). No separate item-history view in v1.

## Soft lock
One confirm in Review listing all touched systems the user is not responsible for.

## Removed behaviour (intentional)
- Hidden mode switching on row click; forced "new vs existing" first step.
- Destination rename / level / type / responsible overwrite.
- Old item always going to a newly created system.
- Full page reload / redirect after submit.

## Grill decisions (2026-12-04)

| # | Topic | Decision |
|---|---|---|
| 1 | Items in Stock/Trash | each item gets **its own subsystem** under the container (name from catalogue item + EUN, level `SUBSYSTEMS_AND_PARTS`) |
| 2 | Emptied container subsystem | **auto soft-deleted** with audit (shown in Review); applies only to container subsystems |
| 3 | Trash | **reversible**: item stays (`deleted=false`); offered only in the *All items* tab, marked "in Trash" |
| 4 | Container protection | container can't be deleted while configured (409), can't hold an item directly; badge in tree/detail; move/rename allowed |
| 5 | Replace with a spare | spare system's `IS_SPARE_FOR` links **always released** (audit both sides, scoped recalc); old item default → **Stock** (Swap optional) |
| 6 | Usage/condition presets | by destination, always editable: regular system → *In System Part* (if Stock/Spare); Stock → *Stock Item*; Trash → condition *Damaged* |
| 7 | New system in Move | inherits **from the parent** like Create (responsible, location, zone; first allowed level; name from catalogue; type left to the cron) |
| 8 | Undelivered order items | hidden in item picker by default, toggle "Show undelivered" (marked); Move/Replace of them allowed |
| 9 | Existing dumping systems | nothing moved automatically; admin picks containers (e.g. `c6a8e743-…` as Trash); items held directly by a chosen container re-wrapped by a manual Cypher |
| 10 | Rollout | feature flag `enableItemPlacementV2` (dev/test on, prod after verification); old wizards stay as fallback until Phase 3; spare enabled in prod together with the flag |
| 11 | GraphQL `Item` mutations | Phase 3: lock (`@mutation(operations: [])`) and delete only the unlinked legacy `/system` page; rest of `systemItem` stays |
| 12 | Orders | UI unchanged; Phase 1 adds API guards to order-line placement: 409 when target system already holds an item or is a container |
