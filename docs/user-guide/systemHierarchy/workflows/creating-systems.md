# Creating systems

## What this is for

Create a new system under an existing one, straight from the Systems Explorer — for example when new equipment, a key system or a part comes online.

The dialog only asks for **Name**, **System Level** and whether it is a **folder**. Responsible person, location and zone are copied from the parent; everything else you fill in afterwards.

## Who can do this

✏️ **Editor** — requires the `systems-edit` role. Without it the menu items are disabled. If you are not responsible for the **parent**, the new system is marked in history as created *outside responsibility* (in test environments you confirm once first). See [Understanding edit permissions](./edit-permissions.md).

See [Access & Responsibilities](../README.md#access--responsibilities) for what these personas mean.

## Prerequisites

- You are in the Systems Explorer.
- The parent already exists.
- See [Key concepts](../README.md#key-concepts) for *system*, *subsystem* and *system level*.

## Where to start

| Where | How |
|---|---|
| Tree | Right-click the parent → **Create System** |
| Leaves table | Right-click a row → **Create subsystem** |
| System detail | **Actions** menu (⋮ in the header) → **Create subsystem** — only when the system's level allows children |
| *Graph* tab | Right-click a node → **Create subsystem** |
| Empty folder | **Create subsystem** button in the empty middle panel — see [Organizing systems into folders](./folders.md) |
| [Systems Overview](../../systems/workflows/opening-a-system.md) | **+** next to a row (*Create Subsystem*), or **Add New** in the toolbar for a top-level system |

## Allowed parent → child levels

Only certain levels are allowed under each parent level:

| Parent level | Allowed child levels |
|---|---|
| *System domain* | *Technology unit* only |
| *Technology unit* | *Technology unit*, *Key systems*, *Trash* |
| *Key systems* | *Key systems*, *Subsystems and parts*, *Trash* |
| *Subsystems and parts* | *Subsystems and parts*, *Trash* |
| *Trash* | none — the menu item is disabled |

The *System Level* picker only offers allowed levels. When only one is allowed, it is shown as a fixed value with the hint *Only "<level>" can be created under <parent level>.* A **top-level** system (from *Add New* in the Systems Overview) can have any level except *Trash*.

## Steps

1. **Right-click the parent in the tree.** The menu offers **Create System**, **Copy System**, **Paste System**, **Convert to leaf** and **Delete System**.

   ![Tree node context menu with Create System, Copy System, Paste System, Convert to leaf and Delete System](../images/tree-context-menu.png)

2. **Click *Create System*.** The **Create new system** dialog opens, with *Subsystem of "<parent>" — <parent level>* under the title.

   ![Create new system dialog with Name, System Level, Folder (show in tree) and the Inherited at creation block](../images/create-system-dialog.png)

3. **Enter a *Name*.** Required.

4. **Pick the *System Level*** (see [Allowed parent → child levels](#allowed-parent--child-levels)).

5. **Decide whether it is a folder.** Tick *Folder (show in tree)* to keep it in the tree even before it has subsystems. Leave it unticked (default) for an end system. See [Organizing systems into folders](./folders.md).

6. **Review *Inherited at creation*.** It lists **Responsible**, **Location** and **Zone** as they are on the parent (*— Not set on parent* when empty). You can change them on the new system later.

7. **Click *Create*.** The toast shows *Creating system...* → *System created successfully*.

   An end system opens on its *Detail* tab so you can keep filling it in. A folder is selected in the tree instead. The parent becomes a folder automatically if it was not one already.

`[VIDEO PLACEHOLDER: 30s — right-click parent in tree → Create System → enter name → click Create → see new system appear with detail tab open]`

## What's populated automatically

**✅ Set on creation:**
- **Name** and **System level** — from the form.
- **Parent system** — the system you right-clicked. Establishes the `HAS_SUBSYSTEM` link.
- **Facility** — taken from your session (same facility scope as you).
- **Responsible**, **Location**, **Zone** — inherited from the parent (when the parent has them set).
- A **History** entry — *created this system*, with you as the author.

**❌ Empty until you fill them in:**
- **Description**, **System code**, **System type**, **Attribute**.
- **Responsible team**, **Owner**, **Operators**, **Maintained by**.
- **Physical item**, any **Engineering relationships**, **Spare-part** flags.
- **Attachments**.

Finish the setup on the new system's *Detail* tab (see [Editing system details](./editing-system-details.md)).

## Limitations

- **Same facility only.** New systems are scoped to your session's facility.
- **Atomic operation.** The system is either created or not — there is no partial state.
- **No bulk create.** One system per dialog. To replicate an existing structure, use [Copying systems](./copying-systems.md) instead.
- **No undo.** If you create a system in the wrong place, move it with [Systems Moving](../../systemsMoving/README.md) or delete it (right-click → *Delete System*).

## Tips & gotchas

- **Pick the parent carefully.** The system level options are derived from the parent's level — picking the wrong parent restricts what you can create. If the picker doesn't show the level you want, you probably need a different parent.
- **Nothing can be created under *Trash*.** It is a holding area; the menu item is disabled there.
- **Read-only users** see the menu items disabled.
- **Inheritance is a one-time copy.** Later changes to the parent's responsible/location/zone do *not* propagate to children — you'd need to update them individually.
- **Right-click anywhere on a node's row.** The whole row is the context-menu trigger, not just the icon.

## Related

- [Navigating the tree](./navigating-the-tree.md)
- [Organizing systems into folders](./folders.md) — creating from the table or an empty folder, and converting between folder and end system.
- [Editing system details](./editing-system-details.md) — for filling in fields the dialog didn't ask for.
- [Copying systems](./copying-systems.md) — when you want to clone an existing structure instead of starting from blank.
- [Managing system people](./managing-system-people.md) — to override the inherited responsible person or set a team.
- Moving a system to a different parent → see the `systemsMoving` module documentation in the [user guide index](../../README.md).
