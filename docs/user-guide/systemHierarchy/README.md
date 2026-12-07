# Systems Explorer (System Hierarchy)

The Systems Explorer (menu **Systems → Explorer**, or the *Systems* tile in the dashboard's *Quick navigation*; previously *Hierarchy*, old links keep working) is the central place to browse, organize, and inspect the tree of systems and subsystems at the facility. It surfaces accountability (responsible person and team), physical-item assignments, engineering relationships between systems, and a full change history.

![System Hierarchy landing page with the system tree on the left and the leaves panel on the right](./images/hierarchy-tree.png)

## Access & Responsibilities

**Today's reality:**
- `systems-view` — browse everything read-only.
- `systems-edit` — edit any system. Every system also has people **responsible** for it; editing a system you are not responsible for is allowed, shows a notice, and is marked in the history. See [Understanding edit permissions](./workflows/edit-permissions.md).
- `admin` — always counts as responsible.

**Personas (today):**

| Persona | Role(s) | Can do |
|---|---|---|
| 👁️ **Viewer** | `systems-view` | Browse the tree, view details, relationships, the graph and history, search and filter |
| ✏️ **Editor** | `systems-edit` | Everything a Viewer can do, plus edit fields (here and in the *Edit System* sheet), manage people, create subsystems, organise folders, copy, delete, assign and move physical items, set required spares, remove spare and relationship links |
| 🛠️ **Admin** | `admin` + `systems-edit` | The Editor capabilities; always counts as responsible |

> ℹ️ **Using a spare** (the *Use* button on the *Spare Parts* tab) is not yet available in production. See [Managing spare parts](./workflows/managing-spare-parts.md).

## Key concepts

- **System** — a hierarchical entity representing a piece of facility infrastructure (e.g. a beamline, a vacuum chamber, a controller).
- **Subsystem** — a system nested under a parent system. A system can have any number of subsystems.
- **End system** — a system with no subsystems of its own that is not a folder; the bottom of a branch. End systems are never shown in the left tree (which lists only folders and systems that *have* children) — they appear in the middle panel. See [Navigating the tree](./workflows/navigating-the-tree.md#finding-a-nodes-own-end-systems).
- **Folder** — a system marked *Folder (show in tree)*. It always shows in the left tree, even while empty, and never in the middle panel's table. A system that has subsystems is always a folder. See [Organizing systems into folders](./workflows/folders.md).
- **System level** — where in the hierarchy a system sits: *System domain*, *Technology unit*, *Key systems*, *Subsystems and parts*, *Trash*. Levels drive colours and decide which levels a new subsystem may have (see [Creating systems](./workflows/creating-systems.md#allowed-parent--child-levels)). The *Trash* level marks a holding area for retired or replaced items — see [Managing spare parts](./workflows/managing-spare-parts.md).
- **System type** — codebook classification of *what kind* of system this is. Used for code generation and filtering.
- **System code** — short identifier for the system, generated based on type, level, and ancestry.
- **Responsible person** — the employee accountable for a system.
- **Responsible team** — the team accountable for a system. Its members count as responsible for the system and everything beneath it — see [Understanding edit permissions](./workflows/edit-permissions.md).
- **Owner** — computed read-only ownership marker.
- **Operators** — employees authorized to operate the system day-to-day.
- **Maintained by** — employees responsible for maintenance of the system.
- **Physical item** — the concrete piece of hardware currently installed in a system. A system holds at most one physical item.
- **Catalogue item** — the abstract product spec a physical item is based on.
- **Catalogue property** — a technical parameter (e.g. voltage, flange size) the physical item inherits from its catalogue item. Shown grouped on the *Physical Item* tab and compactly in the Quick Info sidebar.
- **Modified by service** — a catalogue property whose value was rewritten by a service. The current value is shown with the original catalogue value struck-through, and the property section is badged **Modified**.
- **Relationship** — a directed engineering link between two systems (9 types — see [Managing relationships](./workflows/managing-relationships.md)).
- **Spare part** — a system designated as a spare for another system.
- **Coverage** — the spare-parts metric: how many of the required spares are currently available, color-coded against the configured minimum.

## Layout

The module is a three-panel explorer:

- **Left — *System Tree*.** Resizable. A search box (*Search systems...*) and a *Collapse All* button at the top. Each node shows a folder icon coloured by system level, the name, a badge counting the end systems beneath it, and a small dot when some of them hang directly off that node. On mobile the tree collapses behind a *System Tree* header.
- **Middle — leaves panel or detail.** With a tree node selected, it lists the end systems beneath it as a table (*Filters*, search, *Direct only*, column visibility). Click a row — or *View Detail* for the node itself — to open the **detail**: a header with *Back to list*, the breadcrumb and an *Actions* menu, then the tabs.
- **Right — *Quick Info*.** Shown while a detail is open: images (the system's own, plus read-only *Catalogue images* when its item's catalogue item has any), *Metadata*, *Statistics* (subsystems, spare parts, SP requirement, spare coverage), the physical item (catalogue item link, supplier, identifiers) with its catalogue properties, and on wide screens the system's *Relationships*. On smaller screens it opens from a floating *Info* button.
- **Breadcrumb.** The ancestor path of the open system. Click any ancestor to go there. Long paths collapse to the first ancestor, an ellipsis and the last two.

**Detail tabs**, in order — some appear only when they have content:

| Tab | Shown |
|---|---|
| **Detail** | always |
| **Persons** | always |
| **Physical Item** | when the system has a physical item |
| **Spare Parts** | when spares are assigned to it |
| **Spare For** | when it is a spare for another system |
| **Relationships** | on smaller screens only (on wide screens the list is in *Quick Info*) |
| **Attachments** | always — files and links of the *system*; files of its physical item are on the *Physical Item* tab |
| **History** | always |
| **Graph** | always |

The Explorer remembers the last tab you used and opens the next system on it.

## Common workflows

- [Understanding edit permissions](./workflows/edit-permissions.md) — who is responsible for a system, the one-time confirmation when you are not, and the *Outside responsibility* history badge.
- [Navigating the tree](./workflows/navigating-the-tree.md) — expanding the tree, breadcrumb navigation, and finding a node's own end systems.
- [Searching and filtering](./workflows/searching-and-filtering.md) — search box, the *Direct only* scope control, and the multi-field filter sheet for the leaves panel.
- [Editing system details](./workflows/editing-system-details.md) — edit name, code, level, folder, type, location, zone and description on the *Detail* tab or in the *Edit System* sheet. Includes code generation, level rules and the meaning of *Trash*.
- [Managing system people](./workflows/managing-system-people.md) — responsible person, owner, responsible team, and the operators / maintained-by tables on the *Persons* tab.
- [Managing relationships](./workflows/managing-relationships.md) — the relationship types, the list and the graph, removing a link.
- [Managing spare parts](./workflows/managing-spare-parts.md) — the *Spare Parts* and *Spare For* tabs, using a spare, removing a link, and where spares are assigned.
- [Viewing change history](./workflows/viewing-change-history.md) — the *History* tab timeline and its filters.
- [Creating systems](./workflows/creating-systems.md) — create a subsystem from the tree, the table, the graph, the detail *Actions* menu or an empty folder. A short dialog (name, level, folder); responsible person, location and zone come from the parent.
- [Organizing systems into folders](./workflows/folders.md) — mark a system as a folder so it shows in the tree while empty, convert between folder and end system, and create subsystems from the table or an empty folder.
- [Copying systems](./workflows/copying-systems.md) — copy a system (and optionally its subtree) and paste it under another parent, from the tree or the graph.
- [Deleting systems](./workflows/deleting-systems.md) — right-click → Delete System in the tree, table, or graph. Recursive (removes the whole subtree), confirmed, blocked when physical items are attached.
- [Managing physical items](./workflows/managing-physical-items.md) — the item's fields, catalogue item, properties, orders & services and files, and assigning or moving the item with the *Actions* menu.

To move a system to a different parent, use [Systems Moving](../systemsMoving/README.md) or [Systems Multi-Move](../systemsMultiMove/README.md). For a flat, filterable list of all systems, see the [Systems Overview](../systems/README.md).

## Coming soon

- 🔮 **Using spares in production** — the *Use* button on the *Spare Parts* tab works in test environments and will be switched on in production later.

`[VIDEO PLACEHOLDER: 60s end-to-end walkthrough — open the module, expand the tree to a key system, browse its subsystems in the table, open the detail tabs and the Graph tab, finish on the History tab]`

## Data model reference

> 🔧 *This section is for engineers reading the docs in the repo. The wiki generator strips it.*
>
> Authoritative entity definitions live in `src/server/apollo/schema.graphql`. The soft-lock confirmation is behind the `enableTeamResponsibility` feature flag and spare use behind `enableSparePartsAssignment` (both off in production). Look up `System`, `Item`, `CatalogueItem`, `Order`, `Employee`, `Team`, and `Link` types for full field shapes and relationship directions. The repo is open-source on GitHub.

## Language

This documentation reflects the English UI. The app currently ships English translations only; Hungarian is planned for ELI ALPS but not on the immediate roadmap.
