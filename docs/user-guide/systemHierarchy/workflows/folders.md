# Organizing systems into folders

## What this is for

A **folder** is a system that always shows in the left tree, even before it has any subsystems. Use it to set up a branch of the hierarchy first and fill it later. An **end system** (a leaf) stays out of the tree and appears in the middle panel instead.

You can mark a system as a folder when you create it, or switch it later. A system with subsystems is always a folder, and you cannot turn it back into an end system until those subsystems are gone.

## Who can do this

✏️ **Editor** — requires the `systems-edit` role. If you are not responsible for the system, the change is marked in history. See [Understanding edit permissions](./edit-permissions.md).

See [Access & Responsibilities](../README.md#access--responsibilities) for what these personas mean.

## Prerequisites

- You are looking at the Systems Explorer.
- See [Key concepts](../README.md#key-concepts) for *folder* and *end system*.

## Steps

### Creating a folder

1. **Open the *Create new system* dialog** as described in [Creating systems](./creating-systems.md).
2. **Tick *Folder (show in tree)*.** It is unticked by default, which creates an end system.
3. **Click *Create*.** The new folder is selected in the tree, and the middle panel shows its (still empty) contents.

   `[SCREENSHOT PLACEHOLDER: Create new system dialog with the Folder (show in tree) checkbox ticked below the System level field]`

### Turning an end system into a folder

4. **Right-click the end system in the middle panel's table** and choose **Convert to folder**. It leaves the table and appears in the tree.

   Or open the system and switch on **Folder (show in tree)** on the *Detail* tab (or in the *Edit System* sheet).

   `[SCREENSHOT PLACEHOLDER: Detail tab with the Folder (show in tree) switch between System Level and System Type]`

### Adding a subsystem under an end system

5. **Right-click the end system in the table** and choose **Create subsystem**. The *Create new system* dialog opens with that system as parent. After you create the child, the parent becomes a folder automatically and appears in the tree.

   `[SCREENSHOT PLACEHOLDER: leaves table row right-clicked, context menu showing Create subsystem, Convert to folder, a separator and Delete System]`

### Filling an empty folder

6. **Select the empty folder in the tree.** The middle panel says *No subsystems found* and offers a **Create subsystem** button. It only appears when the folder is really empty: no subsystems, no search or filter, and *Direct only* off.

   `[SCREENSHOT PLACEHOLDER: empty leaves panel for a selected folder with the Create subsystem button below the "No subsystems found" message]`

### Turning a folder back into an end system

7. **Right-click the folder in the tree** and choose **Convert to leaf**. It leaves the tree and appears in its parent's table. If it was the selected node, its parent is selected instead and the system opens in detail.

   Or switch off **Folder (show in tree)** on the *Detail* tab.

   Top-level systems always stay in the tree, so for them *Convert to leaf* and the switch are disabled (*Top-level systems always show in the tree.*).

`[VIDEO PLACEHOLDER: 40s — create a folder from the tree, see it selected and empty, click Create subsystem in the empty panel, then right-click a row in the table and Convert to folder]`

### From the relationship graph

8. **Right-click a node on the system's *Graph* tab**. Besides *Expand*, *View Detail*, *Edit System*, copy / paste and delete, the menu offers **Create subsystem**, with the same rules as above; the parent becomes a folder automatically. Converting to a folder or a leaf is not available in the graph — use the tree, the leaves table or the *Detail* tab. The graph refreshes after the change; the new subsystem shows only when parent-child links are shown in the graph.

   `[SCREENSHOT PLACEHOLDER: graph node right-clicked, context menu showing Expand, View Detail, Edit System, Create subsystem, Copy System / Paste System and Delete System]`

## Limitations

- **Top-level systems always stay in the tree.** Their folder setting can't be changed.
- **A folder with subsystems stays a folder.** *Convert to leaf* is disabled for a tree node that has subsystems, and the *Folder (show in tree)* switch is disabled with the tooltip *A system with subsystems is always a folder. Move or delete its subsystems first.*
- **Creating a subsystem always makes the parent a folder.** This happens automatically.
- ***Create subsystem* follows the level rules.** It is disabled where the level allows no children (*Trash*). See [Allowed parent → child levels](./creating-systems.md#allowed-parent--child-levels).

## Tips & gotchas

- **The tree count badge ignores folders.** It counts end systems only, so a branch made only of empty folders shows `0`.
- **Older systems** were marked as folders by a one-time data update. If an empty branch you expect in the tree is missing, switch on *Folder (show in tree)* for it.
- **Folder changes appear in History** as changes to *Folder (show in tree)*.

## Related

- [Creating systems](./creating-systems.md)
- [Navigating the tree](./navigating-the-tree.md)
- [Editing system details](./editing-system-details.md)
- [Deleting systems](./deleting-systems.md)
