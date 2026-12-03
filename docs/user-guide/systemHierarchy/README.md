# Systems Explorer (System Hierarchy)

The Systems Explorer (menu **Systems → Explorer**, previously *Hierarchy*; old links keep working) is the central place to browse, organize, and inspect the tree of systems and subsystems at the facility. It surfaces accountability (responsible person and team), physical-item assignments, engineering relationships between systems, and a full change history.

![System Hierarchy landing page with the system tree on the left and the leaves panel on the right](./images/hierarchy-tree.png)

## Access & Responsibilities

**Today's reality:**
- `systems-view` — read-only.
- `systems-edit` — edit systems; editing a system you are not **responsible** for asks for a one-time confirmation and is marked in history; see [Understanding edit permissions](./workflows/edit-permissions.md).
- `admin` — edit any system.

**Personas (today):**

| Persona | Role(s) | Can do |
|---|---|---|
| 👁️ **Viewer** | `systems-view` | Browse the tree, view details, view relationships, search and filter, view change history |
| ✏️ **Editor** | `systems-edit` | Everything in Viewer + edit fields (inline here and in the *Edit System* sheet), manage persons, manage relationships, **use and remove spare parts** (feature-flag gated in production), **create subsystems**, organize systems into folders, copy systems, **delete systems**, assign and move physical items |
| 🛠️ **Admin** | `admin` | The Editor capabilities; always counts as responsible (never asked to confirm) |

> 🔮 **Coming soon — Phase 1: split between Editor and Admin**
> - **Admin** will have exclusive edit on systems at `SYSTEM_DOMAIN` and `TECHNOLOGY_UNIT` levels (the strategic top of the tree).
> - **Editor** (`systems-edit`) will be restricted to `KEY_SYSTEMS`, `SUBSYSTEMS_AND_PARTS`, and `TRASH` levels.
> - All derived actions (relationships, persons, items, copy/paste) inherit the same level scope.

> ✅ **Responsibility is confirmed, not enforced**
> Each system has a *responsible person* and a *responsible team*. Editing a system you are not responsible for (directly, via its responsible team, or via an ancestor) is allowed after a one-time confirmation per system; the change is marked *Outside responsibility* in the history. See [Understanding edit permissions](./workflows/edit-permissions.md).

## Key concepts

- **System** — a hierarchical entity representing a piece of facility infrastructure (e.g. a beamline, a vacuum chamber, a controller).
- **Subsystem** — a system nested under a parent system. A system can have any number of subsystems.
- **End system** — a system with no subsystems of its own that is not a folder; the bottom of a branch. End systems are never shown in the left tree (which lists only folders and systems that *have* children) — they appear in the middle panel. See [Navigating the tree](./workflows/navigating-the-tree.md#finding-a-nodes-own-end-systems).
- **Folder** — a system marked *Folder (show in tree)*. It always shows in the left tree, even while empty, and never in the middle panel's table. A system that has subsystems is always a folder. See [Organizing systems into folders](./workflows/folders.md).
- **System level** — classification of where in the hierarchy a system sits: `SYSTEM_DOMAIN`, `TECHNOLOGY_UNIT`, `KEY_SYSTEMS`, `SUBSYSTEMS_AND_PARTS`, `TRASH`. Levels drive both visual styling and (in Phase 1) edit permissions. The `TRASH` level marks a holding area for retired or replaced items — see [Managing spare parts](./workflows/managing-spare-parts.md).
- **System type** — codebook classification of *what kind* of system this is. Used for code generation and filtering.
- **System code** — short identifier for the system, generated based on type, level, and ancestry.
- **Responsible person** — the employee accountable for a system.
- **Responsible team** — the team accountable for a system. Members may edit the system and its subtree — see [Understanding edit permissions](./workflows/edit-permissions.md).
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

- **Left — System tree.** Resizable. Top of the tree has a search box (300 ms debounced) and a *Collapse All* button. Each tree node shows the system name, a folder icon colored by system level, a badge counting the end systems beneath it, and a small dot when some of them hang directly off that node. Selecting a node auto-expands its ancestors. On mobile the tree collapses behind a toggle.
- **Middle — Leaves panel.** Shows the end systems beneath the selected tree node — at any depth by default, or only the direct ones with the *Direct only* checkbox — either as a table (default) or as a relationship graph. Has a toolbar with *Filters*, *Search*, *Direct only*, and *Column visibility* controls, and a view switcher between *Tree View* (table) and *Graph View*.
- **Right — Quick Info sidebar.** On large screens a sticky 320 px panel with statistics (subsystem count, spare-part count, spare coverage), metadata, and — when the system has a physical item — its catalogue properties (with any service-modified values flagged). On smaller screens accessible via a floating *Info* button.
- **Top — Breadcrumb.** Shows the ancestor path of the currently selected system. Clicking any ancestor navigates to it. Long paths collapse with an ellipsis (first ancestor + last two).

When a system is selected for full detail view, a tabbed area replaces the leaves panel with: **Detail**, **Persons**, **Physical Item**, **Spare Parts**, **Spare For**, **Relationships**, **Attachments**, **History**, and (depending on context) **Graph**.

## Common workflows

- [Understanding edit permissions](./workflows/edit-permissions.md) — who is responsible for a system, the one-time confirmation when you are not, and the *Outside responsibility* history badge.
- [Navigating the tree](./workflows/navigating-the-tree.md) — expanding the tree, breadcrumb navigation, switching between table and graph views in the leaves panel, and finding a node's own end systems.
- [Searching and filtering](./workflows/searching-and-filtering.md) — search box, the *Direct only* scope control, and the multi-field filter sheet for the leaves panel.
- [Editing system details](./workflows/editing-system-details.md) — inline edit of name, code, level, type, location, zone, description on the *Detail* tab. Includes system code generation and the special meaning of the `TRASH` level.
- [Managing system people](./workflows/managing-system-people.md) — responsible person, owner, responsible team, and the operators / maintained-by tables on the *Persons* tab.
- [Managing relationships](./workflows/managing-relationships.md) — the 9 engineering relationship types, viewing them in the list and the graph, creating and deleting edges.
- [Managing spare parts](./workflows/managing-spare-parts.md) — *Spare Parts* tab with per-row **Use** + **Remove** actions, *Spare For* tab listing parent systems, the spare-swap wizard, where assignments are made.
- [Viewing change history](./workflows/viewing-change-history.md) — the *History* tab timeline and its filters.
- [Creating systems](./workflows/creating-systems.md) — right-click a parent in the tree to create a new subsystem. Two-field dialog (name + level), inherits responsible/location/zone from the parent.
- [Organizing systems into folders](./workflows/folders.md) — mark a system as a folder so it shows in the tree while empty, convert between folder and end system, and create subsystems from the table or an empty folder.
- [Copying systems](./workflows/copying-systems.md) — copy/paste a system (and optionally its subtree) under a different parent.
- [Deleting systems](./workflows/deleting-systems.md) — right-click → Delete System in the tree, table, or graph. Recursive (removes the whole subtree), confirmed, blocked when physical items are attached.
- [Managing physical items](./workflows/managing-physical-items.md) — viewing the item's fields and catalogue properties (with service-modified values flagged), and assigning or moving the physical item attached to a system.

For moving a system to a different parent, see the **Systems Moving** module — drag-and-drop rearrangement of the hierarchy lives there. See the [user guide index](../README.md).

## Coming soon

- 🔮 **Permission Phase 1** — split `admin` (top-level system edits at `SYSTEM_DOMAIN`, `TECHNOLOGY_UNIT`) from `systems-edit` (lower levels at `KEY_SYSTEMS`, `SUBSYSTEMS_AND_PARTS`, `TRASH`). All derived actions scoped accordingly.
- 🔮 **Use Spare in production** — the spare-swap wizard is live in System Hierarchy in non-production environments. The `enableSparePartsAssignment` feature flag still hides it in production; once enabled the button becomes active everywhere.
- 🔮 **Drag-and-drop move at hierarchy level** — currently move lives in the separate Systems Moving module.

`[VIDEO PLACEHOLDER: 60s end-to-end walkthrough — open the module, expand the tree to a key system, browse its subsystems in table view, switch to graph view, open the detail tabs, finish on the History tab]`

## Data model reference

> 🔧 *This section is for engineers reading the docs in the repo. The wiki generator strips it.*
>
> Authoritative entity definitions live in `src/server/apollo/schema.graphql`. Look up `System`, `Item`, `CatalogueItem`, `Order`, `Employee`, `Team`, and `Link` types for full field shapes and relationship directions. The repo is open-source on GitHub.

## Language

This documentation reflects the English UI. The app currently ships English translations only; Hungarian is planned for ELI ALPS but not on the immediate roadmap.
