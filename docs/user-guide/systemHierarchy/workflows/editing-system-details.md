# Editing system details

## What this is for

Update a system's core attributes: name, system code, level, folder setting, type, location, zone and description. Every field saves on its own when you leave it. The same fields are on the **Detail** tab in the Systems Explorer and in the *Details* section of the **Edit System** sheet (opened from the [Systems Overview](../../systems/workflows/opening-a-system.md), a graph node, the Control Systems code list or the facility layout).

## Who can do this

✏️ **Editor** — requires the `systems-edit` role. Viewers see the same fields read-only.

If you are not **responsible** for the system, your change is still saved and is marked in history. See [Understanding edit permissions](./edit-permissions.md).

See [Access & Responsibilities](../README.md#access--responsibilities) for what these personas mean.

## Prerequisites

- A system's detail is open (click a row in the leaves table, or *View Detail* for the selected tree node), on the **Detail** tab.
- See [Key concepts](../README.md#key-concepts) for *system level*, *system type* and *system code*.

## Steps

### Editing a field

Click a field, change the value, then click outside it to save. **Escape** cancels. A toast confirms: *Saving...* → *Saved successfully* (or *Failed to save*). There is no Save button.

`[SCREENSHOT PLACEHOLDER: Detail tab with Name at the top, then System Code with Generate / Release, System Level, Folder (show in tree), System Type, Location, Zone and Description]`

| Field | How you edit it | Notes |
|---|---|---|
| **Name** | text | In the *Edit System* sheet it is the title at the top. |
| **System Code** | **Generate** / **Release** buttons | See below. |
| **System Level** | dropdown | Only levels allowed under the parent — see below. |
| **Folder (show in tree)** | switch | See [Organizing systems into folders](./folders.md). |
| **System Type** | picker dialog | |
| **Location** | picker dialog | |
| **Zone** | searchable list | |
| **Attribute** | dropdown | Shown only for *Key systems*. |
| **Description** | multi-line text | |

Empty fields show *None entered*.

### System code generation

The **System Code** field has two action buttons next to it: **Generate** and **Release**.

1. **Generate the code.** Click *Generate*. The code is built from the mask of the system's type (see [Understanding the code mask](../../systemTypeEdit/workflows/code-mask.md)) and saved.

   `[SCREENSHOT PLACEHOLDER: System Code row with Generate (and possibly Release) buttons highlighted to the right of the code value]`

2. **Generate is disabled** until a *System Type* is set on the system. Hovering the disabled button shows *System Type is required to generate a code*.

3. **Re-generating an existing code** asks first: *Replace existing system code? Current code "<old>" will be replaced with a new generated code. This action cannot be undone.*

4. **Release the code** with *Release* to clear it, for example when reorganising and the code should be freed. *Release* is hidden when there is no code.

5. **Duplicates are refused** with *System code "<code>" already exists*.

### System level — special meaning

The level drives colours in the tree and tables, and which levels new subsystems may have.

| Level | Meaning |
|---|---|
| *System domain* | Top of the tree. Strategic groupings of systems. |
| *Technology unit* | A major technological unit (for example a beamline or an experimental hall). |
| *Key systems* | An important system within a technology unit. |
| *Subsystems and parts* | The bulk of the hierarchy: subsystems, components, hardware. |
| *Trash* | Holding area for retired or replaced items. **Setting a system to *Trash* does not delete it.** |

**Which levels you can pick.** The dropdown offers the levels allowed under the system's **parent** (the same rules as when creating — see [Allowed parent → child levels](./creating-systems.md#allowed-parent--child-levels)), plus the system's current level. Its own subsystems are not checked, so double-check them after changing a level. A top-level system can have any level except *Trash*.

> 💡 **About *Trash*.** A *Trash* system is a bin inside the hierarchy. When a damaged or replaced item is taken out during a spare swap, it goes by default to the nearest *Trash* system above it. Place *Trash* systems where decommissioned items should collect. See [Managing spare parts](./managing-spare-parts.md).

`[VIDEO PLACEHOLDER: 30s — pick a leaf system, change its name inline, change its system level, click into System Type to open the picker, then click Generate next to the system code and watch it populate]`

## Tips & gotchas

- **Generate before Release.** If you Release a code, the field is empty and Generate becomes available again — but Generate still requires a System Type.
- **Modal pickers stack.** When you open the System Type or Location picker, it opens on top of the detail view — close it via its own close button or the backdrop, not the browser back button.
- **Errors come as toasts.** Watch for *Failed to save* and check the value.
- **Setting the level to *Trash*** does not move or remove anything; it only changes the classification.
- **Description supports line breaks.** For long documents, use *Attachments*.

## Related

- [Managing system people](./managing-system-people.md) — assign responsible person, team, owner, operators, and maintained-by employees on the **Persons** tab.
- [Managing physical items](./managing-physical-items.md) — serial number, usage, condition and notes of the attached item.
- [Managing spare parts](./managing-spare-parts.md) — the role of *Trash* in a spare swap.
- [Viewing change history](./viewing-change-history.md) — every edit on this tab appears in the system's history feed.
