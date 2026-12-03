# Systems Overview

The Systems Overview (**Systems → Overview**) is the flat table of every system at the facility — the same systems as in the [Systems Explorer](../systemHierarchy/README.md) tree, as a sortable, filterable, exportable list. Use it to answer questions across all systems ("critical systems in zone B without a responsible person", "everything built from this catalogue item"), to fix a value quickly in the *Edit System* sheet, or to take a CSV snapshot to a meeting.

![Systems Overview with the toolbar and the systems table](./images/systems-overview.png)

## Access & Responsibilities

**Today's reality:**
- `systems-view` — the table, filters, CSV export, and every system's details read-only.
- `systems-edit` — also create systems, edit them in the *Edit System* sheet, and delete them.

**Personas (today):**

| Persona | Role(s) | Can do |
|---|---|---|
| 👁️ **Viewer** | `systems-view` | Search, filter, sort, choose columns, export to CSV, open a system read-only in the *Edit System* sheet or the Systems Explorer, view spare lists and the graph |
| ✏️ **Editor** | `systems-edit` | Everything a Viewer can do, plus create top-level systems and subsystems, edit fields in the *Edit System* sheet, delete systems |

Editing a system you are not responsible for shows a notice and is marked in history — see *Understanding edit permissions* in the [Systems Explorer](../systemHierarchy/workflows/edit-permissions.md).

## Key concepts

- **System** — the same entity as in the [Systems Explorer](../systemHierarchy/README.md); here each system is a table row.
- **System level** — *System domain*, *Technology unit*, *Key systems*, *Subsystems and parts*, *Trash*.
- **System type** — what kind of system it is (see [System Type Edit](../systemTypeEdit/README.md)).
- **System code** — the system's short identifier.
- **Filter chip** — a badge above the table for each active filter.
- **SP Coverage** — available spares compared with the required number. Rows below 100% are shown in red.
- **Sub Systems Count** — how many subsystems a system has. Rows with subsystems expand in place.

## Layout

- **Toolbar.** **Refresh**, **Add New** (+), **Filters**, **Export CSV**, the *Global search...* field (opens the app-wide search palette, it does not filter the table) and the column-visibility menu. Active filters show as chips below.
- **Table.** Wide and horizontally scrollable; the image, level icon and *Name* columns stay in place. Rows with a physical item are bold; under-covered rows are red.
- **Row buttons.** Next to each name: a pencil (**Edit System**, or **View System** without edit rights), a **+** (**Create Subsystem**), and a **⋮** menu with **View Detail**, **Show Graph**, **Show Spare Parts (N)** / **Show Spare Parts For (N)** when there are any, and **Delete System**.
- **Paging.** 50 rows per page by default.

Default columns: **Name**, **System Code**, **System Type**, **CS Zone**, **Location**, **Responsible**, **Description**, **Importance**, **Sub Systems Count**, **SP Requirement**, **SP Coverage**, **Price**, **Eun**, **Serial Number**, **Catalogue Name**, **Part Number**, **Catalogue Description**, **Catalogue Category**, **Supplier**, **Order Number**.

## Common workflows

- [Searching and filtering the overview](./workflows/searching-and-filtering.md) — the filter sheet, chips, sorting, columns, and global search.
- [Exporting systems to CSV](./workflows/exporting-csv.md) — download the filtered list.
- [Opening a system from the overview](./workflows/opening-a-system.md) — the *Edit System* sheet, the Systems Explorer, expanding rows, creating and deleting.

Most work on a single system (people, physical item, spares, relationships, history) is described in the [Systems Explorer](../systemHierarchy/README.md) guide.

## Coming soon

Nothing announced for this module.

`[VIDEO PLACEHOLDER: 60s end-to-end — open Systems → Overview → add two filters → sort by Importance → hide three columns → Export CSV → open a row in the Edit System sheet]`

## Data model reference

> 🔧 *This section is for engineers reading the docs in the repo. The wiki generator strips it.*
>
> The list is served by `/systems`, the CSV by `/systems/export-to-csv` with the same query. The Edit System sheet uses the REST system detail endpoints shared with the Systems Explorer.

## Language

This documentation reflects the English UI. The app currently ships English translations only; Hungarian is planned for ELI ALPS but not on the immediate roadmap.
