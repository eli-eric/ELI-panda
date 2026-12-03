# Selection rules and validation

## What this is for

Explains why a checkbox is disabled, why **Move Systems here** doesn't show, and what to do when a move fails. The rules make sure a move can never put a system under itself.

## Who can do this

✏️ **Editor** — requires the `systems-edit` role (the page is not available without it).

See [Access & Responsibilities](../README.md#access--responsibilities) for what these personas mean.

## Prerequisites

- You are on **Systems → Multi Move**.
- You know the basic flow — see [Moving multiple systems in one operation](./moving-multiple-systems.md).

## The rules

A disabled checkbox is the only signal; there is no tooltip with the reason. Use this table:

| Table | A row can't be ticked when… | Why |
|---|---|---|
| Left — *Systems to Move* | it is the ticked target parent | A system can't be moved under itself. |
| Left — *Systems to Move* | one of its ancestors is already ticked | It moves along with that ancestor anyway. |
| Right — *Target parent system* | nothing is ticked on the left yet | Pick what to move first. |
| Right — *Target parent system* | it is ticked on the left | A system can't be its own parent. |
| Right — *Target parent system* | it lies beneath a system ticked on the left | That would put a system under its own subsystem. |
| Right — *Target parent system* | another target is already ticked | Only one target. Untick it to choose another. |

### The *Move Systems here* button

The button appears in the target row once a target is ticked. If you later untick every system on the left, the button stays but is disabled, with the tooltip *Please select the systems you want to move before proceeding.*

`[SCREENSHOT PLACEHOLDER: disabled Move Systems here button with its tooltip "Please select the systems you want to move before proceeding."]`

## When the button is missing

1. **No target ticked** — tick one in the right table.
2. **Right-hand checkboxes all disabled** — tick at least one system on the left first.
3. **Can't tick the target you want** — it is beneath a system you ticked on the left, or another target is already ticked. Untick the conflicting row.

## When the move fails

The toast *Something went wrong. Systems didnt move.* means the server refused the move — for example because someone else moved or deleted one of the systems meanwhile.

1. Reload the page.
2. Check where the systems are now.
3. Tick them again and retry.

If it keeps failing, move the systems one at a time with [Systems Moving](../../systemsMoving/README.md) to find the one causing the problem.

## Tips & gotchas

- **Selections are not saved.** Reloading the page clears them.

## Related

- [Moving multiple systems in one operation](./moving-multiple-systems.md)
- Single-system moves and their errors → see [Systems Moving](../../systemsMoving/README.md).
