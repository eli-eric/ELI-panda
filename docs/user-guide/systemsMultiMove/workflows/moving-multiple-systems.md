# Moving multiple systems in one operation

## What this is for

Move a set of systems under one new parent in a single step — for example to gather scattered subsystems under a newly created parent, or to merge several branches into one. Each system keeps everything about it and takes its subsystems along; only its parent changes.

## Who can do this

✏️ **Editor** — requires the `systems-edit` role (the page is not available without it).

See [Access & Responsibilities](../README.md#access--responsibilities) for what these personas mean.

## Prerequisites

- You are on **Systems → Multi Move**.
- You know which systems to move and the single parent they should all go under.
- The new parent exists. Create it first in the [Systems Explorer](../../systemHierarchy/README.md) if needed.
- See [Selection rules and validation](./selection-rules-and-validation.md) for which rows can be ticked.

## Steps

1. **Narrow the left table (*Systems to Move*)** with search and *Filters*. Click a row's name to expand it and reach deeper systems.

2. **Tick the systems to move.** The header checkbox ticks all top-level rows on the current page. When you tick a system, its subsystems can no longer be ticked separately — they move with it anyway.

   ![Systems to Move table with a row ticked and its subsystems disabled](../images/multi-move-sources.png)

3. **Narrow the right table (*Target parent system*)** to the new parent.

4. **Tick the new parent.** You can tick only one. The checkboxes on the right stay disabled until at least one system is ticked on the left.

5. **Click *Move Systems here*,** shown in the ticked parent's row next to its name.

   ![Target parent system table with one row ticked and the Move Systems here button](../images/multi-move-target.png)

6. **Read the toast.**
   - *Systems moved successfully* — both tables update and the selections are cleared.
   - *Something went wrong. Systems didnt move.* — reload the page and check the systems before trying again.

`[VIDEO PLACEHOLDER: 45s — search the left table → tick five systems → search the right table → tick the new parent → click Move Systems here → success toast]`

## What gets changed / preserved

**✅ Changed:**
- The parent of every ticked system.

**✅ Kept:**
- Each system's name, code, type, level and other fields.
- Physical items, people, attachments, history and relationships.
- Everything beneath each moved system.

**❌ Not affected:**
- Systems you did not tick, and the new parent's existing subsystems.

## Limitations

- **One new parent per move.** For different parents, run it once per parent.
- **No confirmation step.** The move runs as soon as you click **Move Systems here**.
- **No level check.** Make sure the new parent's system level fits the systems you move.
- **No undo.** Move the systems back the same way if needed.

## Tips & gotchas

- **Check the target.** Hover its name to see its full path before clicking.
- **Select all covers one page only,** and only top-level rows.
- **Verify afterwards** in the [Systems Explorer](../../systemHierarchy/README.md): select the new parent in the tree to see the moved systems under it.

## Related

- [Selection rules and validation](./selection-rules-and-validation.md)
- Single-system moves → see [Systems Moving](../../systemsMoving/README.md).
- *Editing system details* → see the [Systems Explorer](../../systemHierarchy/README.md) module.
