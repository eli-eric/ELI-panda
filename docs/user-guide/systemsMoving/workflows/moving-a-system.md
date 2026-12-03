# Moving a system to a new parent

## What this is for

Put a system under a different parent while keeping everything else about it. Use it when the organisation changes (a key system moves to another technology unit) or when a system was created in the wrong place. The system keeps its name, code, type, people, physical item, attachments, history and relationships; everything beneath it moves with it.

## Who can do this

✏️ **Editor** — requires the `systems-edit` role (the page is not available without it).

See [Access & Responsibilities](../README.md#access--responsibilities) for what these personas mean.

## Prerequisites

- You are on **Systems → Moving**.
- You know which system to move and which system becomes its new parent.
- The new parent is not the system itself or anything beneath it — see [Resolving move errors](./resolving-validation-errors.md).

## Steps

1. **Find the system to move in the left table.** Use search and *Filters*; click a row's name to expand it and reach deeper systems.

   ![Left table searched for the system to move](../images/moving-search.png)

2. **Find the new parent in the right table** the same way. You can also use the same table if both rows are visible.

3. **Drag the system onto the new parent.** Grab the row by the grip icon next to its name and drop it on the target row.

4. **Check the *Move System* dialog.** It shows:
   - **Target System:** the full path of the new parent — check it is the right one.
   - **Name**, **Responsible Person**, **Control System Zone**, **Location** and **Description**, pre-filled with the system's current values. Change them if the move calls for it (for example a new responsible person).
   - **System Type** and **System Code**, read-only.

   ![Move System dialog with the Target System path and the editable fields](../images/move-system-dialog.png)

5. **Click *Save*.** The system is moved first, then your field changes are saved. The toast shows *Moving <name>...* → *System <name> was moved under <new parent>.*, the dialog closes and both tables update.

   The two steps are not one transaction. If the **move** fails, nothing is saved and the dialog stays open. If the move works but saving the fields fails, the system stays moved and the toast says its field changes were not saved — apply them again in the Systems Explorer. See [Resolving move errors](./resolving-validation-errors.md).

   Click **Exit** instead to cancel; nothing is changed.

`[VIDEO PLACEHOLDER: 35s — search the left table for a subsystem → search the right table for the new parent → drag onto it → dialog shows the Target System path → change the responsible person → Save → toast → both tables update]`

## What gets changed / preserved

**✅ Changed:**
- The system's parent.
- Name, responsible person, zone, location and description, if you changed them in the dialog.
- The system's history records the move (see *System Moves* in *Viewing change history* in the [Systems Explorer](../../systemHierarchy/README.md)).

**✅ Kept:**
- Code, type, level and all other fields.
- The physical item, attachments and people.
- All relationships, including spare links and coverage.
- Everything beneath the system — it moves along.

**❌ Not affected:**
- Other systems, apart from the old and new parent's lists of subsystems.

## Limitations

- **One system per move.** For several at once, use [Systems Multi-Move](../../systemsMultiMove/README.md).
- **No level check.** The move does not check the system-level rules used when creating systems. Make sure the new parent's level fits.
- **No undo.** To reverse a move, drag the system back.

## Tips & gotchas

- **Search before dragging.** In large trees the target can be far away; search the second table straight to it.
- **Check the path.** *Target System:* is your last chance to spot the wrong parent.
- **The branch comes along.** Moving a key system moves every subsystem beneath it.
- **Reload if others are working.** The tables do not update on their own when someone else moves a system.

## Related

- [Resolving move errors](./resolving-validation-errors.md)
- [Systems Multi-Move](../../systemsMultiMove/README.md)
- *Editing system details* and *Copying systems* → see the [Systems Explorer](../../systemHierarchy/README.md) module.
