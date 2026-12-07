# Managing spare parts

## What this is for

See which systems have been designated as spare parts for the currently-selected system, how well-covered the system is against its required minimum, perform a *Use Spare* swap to put a spare into service, and remove a designation that no longer applies. Companion view: the **Spare For** tab shows the inverse — which parent systems this system is registered as a spare for.

## Who can do this

| Action | Where | Role required |
|---|---|---|
| View the *Spare Parts* and *Spare For* tabs | system detail | `systems-view` (👁️ Viewer) |
| **Use** a spare (spare swap) | *Spare Parts* tab → **Use** | `systems-edit` (✏️ Editor) — **not yet available in production** |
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
| **Use** | Opens the spare-swap wizard (tooltip *Use this spare part*). |
| **Remove** (trash) | Asks *Remove this spare part?* and removes the link (*Spare removed*). The spare system itself is not deleted. |

**Interactions:**

- **Click a row** (outside the action buttons) to navigate to the spare system's detail — where you can see its location, catalogue number, parent path, etc.
- **Use button** — opens the spare-swap wizard (see *Using a spare* below).
- **Remove (trash icon)** — disconnects the *Has spare* relationship after confirmation.

### Why the Use button may be disabled

*Use* stays visible but greyed out; hover it for the reason:

| Tooltip | Meaning |
|---|---|
| *Requires SYSTEM_EDIT role* | You don't have `systems-edit`. |
| *Spare parts assignment is disabled* | Using spares is not switched on in this environment (today: production). |
| *This spare has no physical item assigned* | There is no item to install. |

## Using a spare (the swap)

A spare swap operates on **physical items at the system level**, not on the systems themselves. The hierarchy stays put.

1. Open the **Spare Parts** tab on the system you want to replace an item in.
2. Click **Use** on the spare row you want to install.
3. The **Assign Spare Part** wizard opens:
   - **Item Settings:** choose the **Item Condition Status** and **Item Location** for the old item that comes out (both required). *Auto-assign parent system (closest trash in hierarchy)* is ticked by default — the old item goes to the nearest *Trash* system above.
   - **Select Parent System** (only if you unticked auto-assign): pick where the old item goes.
4. **Submit.** The toast shows *Assigning spare part...* → *Spare part successfully assigned to system*, and the tab and coverage update.

### What happens under the hood

1. **Source system** — the in-service system whose item you replaced.
2. **Spare system** — the system you clicked *Use* on.
3. The spare's *physical item* moves into the **source system**.
4. The source system's **old item** is moved out — to the nearest *Trash* system above (default) or to the system you picked.

The item's identity, parameters (EUN, serial, condition status), notes, and service history all carry over with the move. The item is the same database record from before the swap; only its assignment to a system changes.

`[VIDEO PLACEHOLDER: 45s — open Spare Parts tab on a key system, click Use on a spare row, walk through the two wizard steps with default auto-assign on, submit, point out the refreshed coverage header]`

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
- **Plan your *Trash* systems.** A facility-wide convention for where *Trash* systems sit (one per technology unit? one global?) makes the swap default predictable.
- **"Has spare" vs "Spare for"** appear mirrored on the source and on the spare system. Same edge, different perspective.
- **Remove vs Use** — *Remove* drops the link only; no item moves. *Use* moves items.
- **Use the relationship view for the engineering picture** — spares are also visible in the Detail → Graph tab as colored edges. See [Managing relationships](./managing-relationships.md).

## Related

- [Managing relationships](./managing-relationships.md) — for creating the *Has spare* / *Spare for* edges in the broader graph.
- [Editing system details](./editing-system-details.md) — the *Trash* level and other levels.
- [Managing physical items](./managing-physical-items.md) — for how items are assigned and moved (the swap is a special case of moving items).
- Systems Relations module → see [user guide index](../../README.md) — for creating spare-part assignments in bulk.
