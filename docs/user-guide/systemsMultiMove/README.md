# Systems Multi-Move

Systems Multi-Move moves **many systems at once** under one new parent. Where [Systems Moving](../systemsMoving/README.md) moves one system by drag and drop, here you tick the systems to move on the left, tick the new parent on the right, and click **Move Systems here**. Use it for reorganisations, or to gather scattered subsystems under a newly created parent.

Each moved system keeps its identity, name, code, type, physical item, relationships, people, attachments and history, and takes everything beneath it along. Only its parent changes.

![Systems Multi-Move page with its two tables side by side](./images/multi-move-page.png)

## Access & Responsibilities

**Today's reality:**
- The page requires `systems-edit`. The sidebar entry **Systems → Multi Move** is hidden without it, and opening the address directly is refused.
- The `admin` role alone does not open the page.

**Personas (today):**

| Persona | Role(s) | Can do |
|---|---|---|
| 👁️ **Viewer** | `systems-view` | *No access.* Browse the same systems in the [Systems Explorer](../systemHierarchy/README.md) or the [Systems overview](../systems/README.md). |
| ✏️ **Editor** | `systems-edit` | Tick systems to move, tick one new parent, move them all in one step |

## Key concepts

- **Systems to move** — the rows ticked in the left table. All go to the same new parent.
- **Target parent** — the single row ticked in the right table.
- **Selection rules** — which rows can be ticked on each side, so that a move can never put a system under itself. See [Selection rules and validation](./workflows/selection-rules-and-validation.md).

## Layout

Two tables side by side, each with its own search, *Filters*, filter chips, column visibility and paging. Rows with subsystems expand when you click the name.

- **Left — *Systems to Move*.** A checkbox per row, and a header checkbox that ticks all top-level rows on the current page.
- **Right — *Target parent system*.** A checkbox per row; only one can be ticked. Once ticked, the **Move Systems here** button appears in that row, next to the name.
- **Disabled checkboxes** mark rows that the selection rules don't allow right now.

`[SCREENSHOT PLACEHOLDER: left table with several rows ticked, right table with one target ticked and the Move Systems here button next to its name]`

## Common workflows

- [Moving multiple systems in one operation](./workflows/moving-multiple-systems.md) — tick, tick, move.
- [Selection rules and validation](./workflows/selection-rules-and-validation.md) — why a checkbox is disabled, and what to do when a move fails.

For moving a single system, see [Systems Moving](../systemsMoving/README.md). For relationships (not parents), see [Systems Relations](../systemsRelations/README.md).

## Coming soon

Nothing announced for this module.

`[VIDEO PLACEHOLDER: 60s end-to-end — open Multi Move → search the left table for the systems to move → tick five → search the right table for the new parent → tick it → Move Systems here appears in its row → click → "Systems moved successfully"]`

## Data model reference

> 🔧 *This section is for engineers reading the docs in the repo. The wiki generator strips it.*
>
> The move is a single `POST /systems/move` (`systemsMove`) with `{ systemsToMoveUids: string[], targetParentSystemUid: string }`; the server returns `text/plain`. Selection rules live in `src/modules/systems-multi-move/systems-multi-move.cont.tsx`.

## Language

This documentation reflects the English UI. The app currently ships English translations only; Hungarian is planned for ELI ALPS but not on the immediate roadmap.
