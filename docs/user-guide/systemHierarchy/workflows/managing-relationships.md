# Managing relationships

## What this is for

See and remove the **engineering relationships** of a system — directed links that say how systems depend on each other (one is powered from another, one cools another, one sends data to another, and so on). Unlike the parent–child tree, these links cross the tree freely.

Relationships are **created** in [Systems Relations](../../systemsRelations/README.md), one at a time or in bulk. In the Systems Explorer you view them as a list or a graph, and remove them.

## Who can do this

| Action | Role required |
|---|---|
| View the list and the graph | `systems-view` (👁️ Viewer) |
| Remove a relationship | `systems-edit` (✏️ Editor) |
| Create relationships | `systems-edit`, in [Systems Relations](../../systemsRelations/README.md) |

See [Access & Responsibilities](../README.md#access--responsibilities) for what these personas mean.

## Prerequisites

- A system's detail is open.
- See [Key concepts](../README.md#key-concepts) for terminology.

## The relationship types

Eight engineering types, plus the parent–child link of the tree. The list groups links into **Inbound** (pointing at this system) and **Outbound** (going from it).

| Type | Outbound label | Inbound label | Meaning |
|---|---|---|---|
| **Has Subsystem** | — | — | The tree itself; shown only in the graph. |
| **Is Spare For** | Spare for | Has spare | One system is a spare for another. See [Managing spare parts](./managing-spare-parts.md). |
| **Is Cooled From** | Cooled from | Cools | Cooling supply. |
| **Is Powered From** | Powered from | Powers | Electrical power supply. |
| **Is Controlled By** | Controlled by | Controls | Which system controls this one. |
| **Is Interlocked By** | Interlocked by | Interlocks | Part of the safety interlock chain. |
| **Provides Data To** | Provides data to | Receives data from | Data acquisition and telemetry. |
| **Directs Beam To** | Directs beam to | Receives beam from | Beam routing along the beamline. |
| **Provides Vacuum For** | Provides vacuum for | Receives vacuum from | Vacuum supply. |

## Where you see them

### The *Relationships* list

On wide screens it is at the bottom of the *Quick Info* sidebar; on smaller screens it is the **Relationships** tab.

- **Inbound** first, then **Outbound**.
- Each row: the direction label (for example *Cooled from*), the related system as a clickable pill (name and code), and — for Editors — a delete icon.
- Click the pill to open that system.

`[SCREENSHOT PLACEHOLDER: Relationships list with Inbound and Outbound groups, colored direction labels, system pills and delete icons]`

### The *Graph* tab

The **Graph** tab draws the system and the systems it is linked to.

`[SCREENSHOT PLACEHOLDER: Graph tab with the current system in the middle, relationship edges to neighbours in different colours, the toolbar and the legend]`

## Steps

### Viewing the graph

1. **Open the *Graph* tab.** The legend explains the edge colours. Drag to pan, scroll to zoom.

2. **Use the toolbar:** *Search nodes...*, the *All Levels* filter, an *All Types* filter (when the graph contains typed systems), the *All Relationships* menu where you tick which link types to show, a reset button, **Refresh graph**, and the vertical / horizontal layout buttons. Parent–child links (*Has Subsystem*) are hidden unless you tick them. When nothing is linked, the graph says *No connected systems for selected relationship filters*.

3. **Click an edge** to open the *Relationship Detail* sheet with its *Source*, *Target*, *Type* and *Description*. Clicking a node does nothing, so you can pan freely.

4. **Right-click a node** for its menu: *Expand* (and *Load 10 More* when it has more links), *View Detail*, *Edit System* (the *Edit System* sheet), *Create subsystem*, *Copy System* / *Paste System* and *Delete System*. The last ones need edit rights and follow the same rules as in the tree — see [Organizing systems into folders](./folders.md), [Copying systems](./copying-systems.md) and [Deleting systems](./deleting-systems.md). The graph refreshes by itself afterwards.

   `[SCREENSHOT PLACEHOLDER: graph node right-clicked, menu with Expand, View Detail, Edit System, Create subsystem, Copy System, Paste System and Delete System]`

### Removing a relationship

5. **Click the delete icon** on the row in the *Relationships* list and confirm *Delete this relationship?* The toast shows *Deleting relationship…* → *Relationship deleted*. The link disappears from both systems.

   `[SCREENSHOT PLACEHOLDER: confirmation "Delete this relationship?" with Cancel and Continue buttons]`

6. If the link was already gone you see *Relationship was not found (may have been already deleted)*.

`[VIDEO PLACEHOLDER: 30s — open a system, look at the Relationships list, open the Graph tab, filter to one relationship type, click an edge to see its detail, then delete a link from the list]`

## Tips & gotchas

- **Direction matters.** *Cooled from A* means cooling flows from A into this system. The graph shows direction with arrows.
- **Spares appear here too,** but the *Spare Parts* tab is more useful for coverage. See [Managing spare parts](./managing-spare-parts.md).
- **No undo.** Removed links have to be created again in [Systems Relations](../../systemsRelations/README.md).
- **Creating links:** open the system's **Actions → Assign Spares** for spares, or go to [Systems Relations](../../systemsRelations/workflows/assigning-relationships-in-bulk.md) for any type.

## Related

- [Managing spare parts](./managing-spare-parts.md) — *Spare for* / *Has spare* in detail.
- [Viewing change history](./viewing-change-history.md) — added and removed links appear in the history of both systems.
- [Systems Relations](../../systemsRelations/README.md) — creating relationships.
