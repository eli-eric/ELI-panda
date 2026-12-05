# Managing spare parts

## What this is for

See which systems have been designated as spare parts for the currently-selected system, how well-covered the system is against its required minimum, perform a *Use Spare* swap to put a spare into service, and remove a designation that no longer applies. Companion view: the **Spare For** tab shows the inverse — which parent systems this system is registered as a spare for.

## Who can do this

| Action | Where | Role required |
|---|---|---|
| View the *Spare Parts* and *Spare For* tabs | system detail | `systems-view` (👁️ Viewer) |
| **Use** a spare (= *Replace item…*) | *Spare Parts* tab → **Use** | `systems-edit` (✏️ Editor) — with the new placement flow (`enableItemPlacementV2`, rolling out) also in production |
| **Remove** a spare link | trash icon on either tab | `systems-edit` (✏️ Editor) |
| Set the required number of spares | **Actions → Set Minimal Spares** | `systems-edit` (✏️ Editor) |
| Assign spares | **Actions → Assign Spares**, or [Systems Relations](../../systemsRelations/workflows/assigning-spare-parts.md) | `systems-edit` (✏️ Editor) |

## Prerequisites

- A system's detail is open. The **Spare Parts** tab appears only when spares are assigned to the system, and **Spare For** only when it is a spare for another system.
- See [Key concepts](../README.md#key-concepts) for terminology (spare part, coverage, physical item, catalogue item).

## The Spare Parts tab

Lists all systems flagged as a spare *for* the currently-selected system, plus the aggregate coverage at the top. Same row-card layout as the *Spare For* tab.

`[SCREENSHOT PLACEHOLDER: Spare Parts tab with header "Spare Parts" on the left and a color-coded "Available 3 out of 5 required" on the right; below it a list of spare rows, each showing an icon, the spare's name, a coverage badge, an EUN badge, then a Use button and a trash icon]`

**Header:** *Available {available} out of {required} required* — available spares against the required number (set with **Actions → Set Minimal Spares**). 🔴 Red when below the requirement, 🟢 green otherwise.

**Each row shows:**

| Element | What it shows |
|---|---|
| (Icon) | Item-usage icon for the spare's physical item (in use, in storage, …). |
| **Name** | Spare-part system name, with its system code, location and part number in small grey text below (whichever are set). |
| **Coverage badge** | Numeric coverage value for this individual spare, two decimals. |
| **EUN badge** | Equipment Unique Number of the spare's physical item (only when the spare has an item assigned). |
| **Use** | Opens *Replace item…* with this spare's item pre-selected (tooltip *Use this spare part*). |
| **Remove** (trash) | Asks *Remove this spare part?* and removes the link (*Spare removed*). The spare system itself is not deleted. |

**Interactions:**

- **Click a row** (outside the action buttons) to navigate to the spare system's detail — where you can see its location, catalogue number, parent path, etc.
- **Use button** — opens *Replace item…* with the spare pre-selected (see *Using a spare* below).
- **Remove (trash icon)** — disconnects the *Has spare* relationship after confirmation.

### Why the Use button may be disabled

*Use* stays visible but greyed out; hover it for the reason:

| Tooltip | Meaning |
|---|---|
| *Requires SYSTEM_EDIT role* | You don't have `systems-edit`. |
| *Spare parts assignment is disabled* | Using spares is not switched on in this environment (only while the new placement flow is off). |
| *This spare has no physical item assigned* | There is no item to install. |

## Using a spare (the swap)

> 🚧 **Rollout.** Using a spare is now part of **Replace item…** (feature flag `enableItemPlacementV2`, on in dev/test, production after verification). While the flag is off, *Use* opens the older *Assign Spare Part* wizard described under [Legacy wizard](#legacy-wizard-while-the-new-flow-is-off).

A spare swap operates on **physical items at the system level**, not on the systems themselves. The hierarchy stays put.

1. Open the **Spare Parts** tab on the system you want to replace an item in.
2. Click **Use** on the spare row you want to install. The **Replace item** dialog opens with the spare's item already picked (tab *Spares for this system*). If this system is empty, the dialog opens as **Add item**.
3. **Current item goes to** — **Stock** by default; or **Trash**, **Swap** (into the spare's system) or **Other system…**. Its *Usage* / *Condition* are pre-filled (Stock → *Stock Item*, Trash → *Damaged*) and editable.
4. **The spare's system afterwards** — **Keep empty** (default) or **Delete** (only without subsystems).
5. **Next** → **Review**: the moves, the spare system's released *spare for* links, item field changes. **Replace** to confirm.

See [Managing physical items → Replace item](./managing-physical-items.md#replace-item-another-item-comes-into-this-system) for the full dialog.

### What happens under the hood

1. The spare's *physical item* moves into this system; its usage becomes *In System Part* unless you change it.
2. This system's **old item** goes where you chose (Stock / Trash get a per-item subsystem under the facility's container).
3. The spare system's **spare links are always released** (it no longer holds an item), so coverage is recalculated for the systems it covered. Both sides record the change in history.
4. Every touched system's *History* shows the item moving in / out, linked to the other system.

The item's identity, parameters (EUN, serial), notes, and service history all carry over. Only its assignment to a system changes.

`[VIDEO PLACEHOLDER: 45s — open Spare Parts tab, click Use on a spare row, keep "Current item goes to Stock", review the released spare links, confirm, point out the refreshed coverage header]`

### Legacy wizard (while the new flow is off)

The **Assign Spare Part** wizard: **Item Settings** — *Item Condition Status* and *Item Location* for the old item (both required); *Auto-assign parent system (closest trash in hierarchy)* is ticked by default. **Select Parent System** (only if you unticked auto-assign). Submit → *Spare part successfully assigned to system*.

## The Spare For tab

The inverse view of *Spare Parts*. Lists the parent systems this system is registered as a spare for. Useful when you're looking at a spare system and want to know **what it could replace**.

`[SCREENSHOT PLACEHOLDER: Spare For tab with two rows showing parent system icon, name (one in red) with code · location · part number below, EUN badge, an arrow, and a trash icon]`

**Each row shows:**

- Item-usage icon for the parent system's physical item.
- Parent system name — shown in **red** when that system's spare coverage is below 100 % (it lacks spares, so this one matters).
- Below the name, in small grey text: the parent's system code, location and part number (whichever are set).
- EUN badge (if the parent has a physical item attached).
- A right-pointing arrow indicating the row is clickable.
- A trash icon (right-aligned) to remove this designation.

**Interactions:**

- **Click a row** (outside the trash icon) to navigate to the parent system.
- **Trash icon** — asks *Remove this designated spare relationship?* and removes the link (*Designated spare removed*).

## Where assignments are made

Spares are **assigned** outside these tabs:

- **Actions → Assign Spares** in the system's detail opens [Systems Relations](../../systemsRelations/workflows/assigning-spare-parts.md) with this system pre-selected as the target and matching spare candidates pre-filtered, or
- [Systems Relations](../../systemsRelations/README.md) directly, for bulk work.

**Using** or **removing** a spare happens here, on the *Spare Parts* / *Spare For* tabs.

## Tips & gotchas

- **Coverage is computed automatically** from the spare relationships and their items — you don't enter it manually.
- **A spare without a physical item is still listed** but contributes nothing to coverage. The *Use* button on that row is disabled until an item is attached.
- **Stock and Trash are configured once per facility** by an administrator ([Item containers](../../administration/workflows/configuring-item-containers.md)). If they are not set, the Stock / Trash choices are disabled with a hint.
- **"Has spare" vs "Spare for"** appear mirrored on the source and on the spare system. Same edge, different perspective.
- **Remove vs Use** — *Remove* drops the link only; no item moves. *Use* moves items.
- **Use the relationship view for the engineering picture** — spares are also visible in the Detail → Graph tab as colored edges. See [Managing relationships](./managing-relationships.md).

## Related

- [Managing relationships](./managing-relationships.md) — for creating the *Has spare* / *Spare for* edges in the broader graph.
- [Editing system details](./editing-system-details.md) — the *Trash* level and other levels.
- [Managing physical items](./managing-physical-items.md) — for how items are assigned and moved (the swap is a special case of moving items).
- Systems Relations module → see [user guide index](../../README.md) — for creating spare-part assignments in bulk.
