# Opening a system from the overview

## What this is for

Go from a row in the list to the system itself — either in the **Edit System** sheet on top of the table (quick fixes without losing your place), or in the full [Systems Explorer](../../systemHierarchy/README.md) (tree, tabs, history). This page also covers the other row actions: creating subsystems, the graph, spare lists and deleting.

## Who can do this

👁️ All personas — opening and viewing need `systems-view`. Editing, creating and deleting need `systems-edit`.

See [Access & Responsibilities](../README.md#access--responsibilities) for what these personas mean.

## Prerequisites

- You are on **Systems → Overview**.
- The row you want is visible — narrow the list first if needed, see [Searching and filtering the overview](./searching-and-filtering.md).

## Steps

### Open the *Edit System* sheet

1. **Click the pencil** next to the name (tooltip *Edit System*, or *View System* without edit rights), or click the row's **image**. The **Edit System** sheet opens on the right.

   `[SCREENSHOT PLACEHOLDER: Edit System sheet open over the overview, with breadcrumb, title, "Open in Systems Explorer" link and the Details and People sections]`

2. **Edit fields directly.** Each field saves on its own when you leave it (*Saving...* → *Saved successfully*); there is no Save button. The sheet has collapsible sections: **Details**, **People**, and — when they apply — **Physical item**, **Catalogue properties**, **Orders & services**, **Spare parts (N)**, **Spare for (N)**, **Subsystems (N)**, and **Activity** (history). See *Editing system details* in the [Systems Explorer](../../systemHierarchy/workflows/editing-system-details.md).

3. **Close the sheet** to return to the table exactly where you were. **Open in Systems Explorer** takes you to the full view instead.

### Open in the Systems Explorer

4. **Open the row's ⋮ menu and choose *View Detail*.** The system opens in the Systems Explorer **in a new browser tab**, with the tree expanded to it. The address is `/systems/explorer?leaf=<id>`; old `/system/<id>` and `/systems/hierarchy` links still work.

   `[SCREENSHOT PLACEHOLDER: row ⋮ menu open with View Detail, Show Graph, Show Spare Parts and Delete System]`

### Expand subsystems in place

5. **Click the name** of a row with subsystems to expand it; click again to collapse. Clicking the name does not open the system.

### Other row actions

- **+ (*Create Subsystem*)** — opens the *Create new system* dialog with this row as the parent. See *Creating systems* in the [Systems Explorer](../../systemHierarchy/workflows/creating-systems.md).
- **Add New** (+ in the toolbar) — creates a **top-level** system (any level except *Trash*). After *Create*, the *Edit System* sheet opens so you can fill in the rest.
- **⋮ → Show Graph** — the system's relationships as a graph in a dialog.
- **⋮ → Show Spare Parts (N)** / **Show Spare Parts For (N)** — read-only lists of spares, shown when there are any.
- **⋮ → Delete System** (edit rights only) — asks *Are you sure you want to delete this <name> and all sub-systems?* and deletes the system with everything beneath it. If it is still linked to other data, you see *System <name> cannot be deleted due to existing relationships.*

`[VIDEO PLACEHOLDER: 30s — search a system → click its pencil → change the description in the Edit System sheet → close → open ⋮ → View Detail → the Systems Explorer opens in a new tab]`

## Tips & gotchas

- **Sheet for quick fixes, Explorer for context.** The sheet keeps your filters and scroll position; the Explorer shows the tree, tabs and full history.
- **The same rules apply in the sheet.** Not being responsible for a system shows the same notice as in the Explorer — see *Understanding edit permissions* in the [Systems Explorer](../../systemHierarchy/workflows/edit-permissions.md).
- **Recently visited.** Systems you open in the sheet or the Explorer appear under *Recently visited* on the dashboard — see [Getting around](../../getting-around.md).

## Related

- [Searching and filtering the overview](./searching-and-filtering.md)
- [Exporting systems to CSV](./exporting-csv.md)
- Working on a single system → see the [Systems Explorer](../../systemHierarchy/README.md) module.
