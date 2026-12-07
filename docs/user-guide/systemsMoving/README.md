# Systems Moving

Systems Moving is where you **move one system to a new parent** — together with everything beneath it. The page shows two system tables side by side: drag a system from one onto its new parent in the other, check the details in the dialog, and save. Use it when the facility is reorganised, or when a system was created under the wrong parent.

A move is not a copy. The system keeps its identity, name, physical item, relationships, attachments and history; only its parent changes. The move is recorded in its history.

![Systems Moving page with two system tables side by side](./images/moving-page.png)

## Access & Responsibilities

**Today's reality:**
- The page requires `systems-edit`. The sidebar entry **Systems → Moving** is hidden without it, and opening the address directly is refused.
- The `admin` role alone does not open the page.

**Personas (today):**

| Persona | Role(s) | Can do |
|---|---|---|
| 👁️ **Viewer** | `systems-view` | *No access.* |
| ✏️ **Editor** | `systems-edit` | Drag a system onto a new parent, adjust a few fields in the dialog, save the move |

## Key concepts

- **Move** — change a system's parent. Everything beneath it moves too.
- **Source** — the system you drag.
- **Target (new parent)** — the row you drop it on.
- **Invalid target** — the source itself or anything beneath it. Dropping there is refused.

## Layout

- **Two tables, same layout.** Each has its own search, *Filters*, filter chips and paging, and works like the [Systems overview](../systems/README.md) table: rows with subsystems expand when you click the name.
- **Drag handle.** Each row's name has a grip icon; drag the row by it.
- **Drop target.** Any row in either table — including the same table.
- **Hide / show.** The − button (*Hide systems window*) hides a table to give the other one the full width; + (*Show systems window*) brings it back.

![Systems Moving with a branch expanded in each table and drag handles next to the names](./images/moving-tables.png)

## Common workflows

- [Moving a system to a new parent](./workflows/moving-a-system.md) — drag, check the dialog, save.
- [Resolving move errors](./workflows/resolving-validation-errors.md) — what each error means and what to do.

To move many systems under one parent at once, use [Systems Multi-Move](../systemsMultiMove/README.md). To edit a system without moving it, see *Editing system details* in the [Systems Explorer](../systemHierarchy/README.md).

## Coming soon

Nothing announced for this module.

`[VIDEO PLACEHOLDER: 50s end-to-end — open Systems Moving → search the left table for the system to move → search the right table for the new parent → drag the system onto it → Move System dialog with the Target System path → change the responsible person → Save → toast confirms the move]`

## Data model reference

> 🔧 *This section is for engineers reading the docs in the repo. The wiki generator strips it.*
>
> Save runs two GraphQL calls in sequence: `MoveSystemMutation` (a custom resolver that replaces the `HAS_SUBSYSTEM` edge and writes `WAS_MOVED_FROM` on the old parent) and then `UpdateSystemMovingMutation` (name, description, location, responsible, zone). They are not one transaction: a failed move saves nothing; a failed update leaves the system moved. See `src/server/apollo/resolvers/moveSystemResolver.ts`.

## Language

This documentation reflects the English UI. The app currently ships English translations only; Hungarian is planned for ELI ALPS but not on the immediate roadmap.
