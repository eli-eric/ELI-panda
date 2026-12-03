# Systems Relations

Systems Relations is the workbench for creating engineering relationships **in bulk**. Where a single system's *Relationships* tab in the [Systems Explorer](../systemHierarchy/README.md) handles one link at a time, this page lets you say "these ten spare units are spares for those three systems" or "everything in this rack is powered from that switchboard" in one step. It is also the main place to assign **spare parts** (*Is Spare For*), which drive the spare-parts coverage shown across the app.

![Systems Relations page with the Source Systems and Target Systems tables](./images/relations-page.png)

## Access & Responsibilities

**Today's reality:**
- The page requires `systems-edit`. The sidebar entry **Systems → System Relations** is hidden without it, and opening the address directly is refused.
- The `admin` role alone does not open the page.

**Personas (today):**

| Persona | Role(s) | Can do |
|---|---|---|
| 👁️ **Viewer** | `systems-view` | *No access.* View a system's relationships on its *Relationships* and *Graph* tabs in the [Systems Explorer](../systemHierarchy/README.md). |
| ✏️ **Editor** | `systems-edit` | Filter both tables, select sources and targets, pick a relationship type, create the relationships |

## Key concepts

- **Relationship** — a directed engineering link between two systems, with a *source*, a *target* and a *type*. Each type reads one way from the source and the other way from the target.
- **Source system** — the *from* side. For *Is Spare For* it is the spare; for *Is Powered From* it is the system that receives power.
- **Target system** — the *to* side. For *Is Spare For* it is the system being covered; for *Is Powered From* it is the power supply.
- **Spare Parts Coverage** — available spares divided by the required minimum. Rows below 1 are shown in red.

### Relationship types you can assign

| Type (as in the dropdown) | Seen from the source | Seen from the target |
|---|---|---|
| **Is Spare For** | Spare for | Has spare |
| **Is Cooled From** | Cooled from | Cools |
| **Is Powered From** | Powered from | Powers |
| **Is Controlled By** | Controlled by | Controls |
| **Is Interlocked By** | Interlocked by | Interlocks |
| **Provides Data To** | Provides data to | Receives data from |
| **Directs Beam To** | Directs beam to | Receives beam from |
| **Provides Vacuum For** | Provides vacuum for | Receives vacuum from |

The parent–child link (*Has Subsystem*) is not assigned here; it comes from the hierarchy itself. Change it with [Systems Moving](../systemsMoving/README.md) or [Systems Multi-Move](../systemsMultiMove/README.md).

## Layout

Two tables side by side, each with its own search, *Filters*, filter chips, column visibility and pagination. Rows with subsystems can be expanded.

- **Left — *Source Systems*.** A checkbox per row and a select-all checkbox in the header.
- **Right — *Target Systems*.** The same, plus the **Relationship Type** dropdown (starts on *Is Spare For*) and the **Assign Relationship** button in the toolbar.
- A system ticked on one side cannot be ticked on the other; its checkbox is disabled there.
- **Assign Relationship** is enabled once at least one row is ticked on each side.

`[SCREENSHOT PLACEHOLDER: both tables with rows ticked on each side, the Relationship Type dropdown and the Assign Relationship button in the right toolbar]`

## Common workflows

- [Assigning relationships in bulk](./workflows/assigning-relationships-in-bulk.md) — pick sources, pick targets, pick a type, assign.
- [Assigning spare parts](./workflows/assigning-spare-parts.md) — the *Is Spare For* case, with its part-number and system-type check.
- [Inspecting and removing relationships](./workflows/inspecting-and-removing.md) — where to check what was created, and how to remove a link.

For one system's relationships in a list or a graph, see *Managing relationships* in the [Systems Explorer](../systemHierarchy/README.md).

## Coming soon

Nothing announced for this module.

`[VIDEO PLACEHOLDER: 60s end-to-end — open System Relations → filter the source table to spare units of one part number → filter the target table to the systems they cover → tick sources and targets → keep Is Spare For → Assign Relationship → confirm the part-number warning if it appears → read the "Relationships created" toast]`

## Data model reference

> 🔧 *This section is for engineers reading the docs in the repo. The wiki generator strips it.*
>
> Bulk create is `POST /system/relationships/batch` (`systemRelationshipsBatch`) with `sourceUids[]`, `targetUids[]` and `relationshipType`; it returns `{ created, skipped, skippedDetails[] }` (the UI shows only the counts). Relationship definitions live in `src/modules/systemHierarchy/types/graph.ts` (`RELATIONSHIP_DEFINITIONS`).

## Language

This documentation reflects the English UI. The app currently ships English translations only; Hungarian is planned for ELI ALPS but not on the immediate roadmap.
