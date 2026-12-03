# Managing physical items

## What this is for

Attach a concrete piece of hardware (a *physical item*) to the currently-selected system, or move a hardware item from one system to another while preserving its identity, parameters, and service history. Physical items represent the real-world equipment installed against the abstract systems in the hierarchy.

This workflow covers the **Physical Item** tab and two entries of the **Actions** menu (⋮ in the detail header): **Assign Item** (shown when the system has no item) and **Move Item** (shown when it has one). The same menu also has **Create subsystem** (see [Creating systems](./creating-systems.md)), **Assign Spares** and **Set Minimal Spares** (see [Managing spare parts](./managing-spare-parts.md)).

## Who can do this

✏️ **Editor** — the *Actions* menu items, editing the item's fields and uploading or deleting the item's files require the `systems-edit` role; without it they are disabled (files are read-only). Edits outside your responsibility are marked in history — see [Understanding edit permissions](./edit-permissions.md).

See [Access & Responsibilities](../README.md#access--responsibilities) for what these personas mean.

## Prerequisites

- You have a system selected.
- You know whether the item already exists in the catalogue (it should — items are created upstream from a catalogue spec via an order; see *Lifecycle recap* below).
- See [Key concepts](../README.md#key-concepts) for terminology (catalogue item, physical item, EUN, serial number, item usage).

## Lifecycle recap

Before doing the action, here is where physical items come from. The catalogue / order modules cover this end-to-end; the System Hierarchy module only handles the assignment and movement steps:

1. **Catalogue** — every item starts as a *catalogue item*, an abstract product spec with properties, supplier, and manufacturer link.
2. **Order** — when procuring hardware, an order is created with order lines; each delivered order line produces a *physical item* in the system.
3. **Assignment** *(this workflow)* — the item is assigned to a system.
4. **Movement** *(this workflow)* — the item can later be moved to a different system without losing its identity, EUN, serial number, condition status, notes, or service history.

> 💡 **One item per system.** A system holds at most one physical item. To put an item on a system that already has one, use *Move Item* — the wizard asks where the existing item should go.

> The **Physical Item** tab lets you inline-edit the item's key fields — *Serial Number*, *Item Usage*, *Condition Status*, and *Item notes* — and shows what the item is (its catalogue item, supplier and description), its catalogue properties, its orders and services, and its files. Field edits are recorded in the system's change history.

> 💡 **Property values are not edited per item.** A property's value comes from the **catalogue item**, and a **service** recorded on the item can override it (shown as *was …*). To change a value for every item of that type, edit the catalogue item in the [Catalogue Explorer](../../catalogue/README.md); to change it for this one item, add a [service line](../../orders/workflows/adding-service-lines.md) for it on an order. There is no separate per-item value to edit in the system detail.

## Viewing item details and catalogue properties

The **Physical Item** tab is the read/edit surface for the hardware attached to the selected system.

1. **Open the system in detail view and select the *Physical Item* tab.** The top block shows the item's fields:
   - *Eun* — read-only identifier.
   - *Catalogue item* — the catalogue product this item is based on. Click it to open the item in the **Catalogue Explorer**.
   - *Part Number*, *Manufacturer / supplier* and *Catalogue description* — read-only, from the catalogue item. The description is shown only when the catalogue item has one.
   - *Serial Number*, *Item Usage*, *Condition Status*, *Item notes* — editable inline; click a field to change it. A toast confirms each save, and the change appears in the system's *History* tab.

   `[SCREENSHOT PLACEHOLDER: Physical Item tab top block — Eun, Catalogue item as a link with an external-link icon, Part Number, Manufacturer / supplier, Catalogue description, then the editable fields]`

2. **Below the fields, the *Catalogue Properties* block** lists the technical parameters the item inherits from its catalogue item — grouped by category (for example *Other*, *TMP parameters*, *Flanges*). These are read-only.

   ![Physical Item tab with the item fields and its catalogue properties](../images/physical-item-tab.png)

3. **Properties changed by a service are flagged.** When a service has rewritten a catalogue value, the row shows the **current** value with the original struck-through next to it (e.g. *240V ⚠ was 220V*), and the section header carries a **Modified** badge. Parameters a service added that the catalogue never had are listed as normal rows.

4. **Orders & services.** Below the properties, the purchase order the item came from and any service items recorded on it — each with *Order* / *Service*, *Delivered* / *Pending* and a date. Click a row to open the order in a new tab. The block is hidden when the item has no orders.

5. **Physical item files.** At the bottom, the files and links attached to the **item itself** (data sheets, calibration certificates, …). They follow the item when it moves to another system. Editors can upload, add links and delete; everyone else sees them read-only. Files of the *system* (not the item) are on the *Attachments* tab.

   `[SCREENSHOT PLACEHOLDER: Physical Item tab bottom — Orders & services list with one order row and one service row, then the Physical item files table with Upload and Add link buttons]`

> The **Edit System** sheet has the same item fields in its *Physical item* section, plus collapsed *Catalogue properties*, *Orders & services* and *Physical item files* sections.

> **Catalogue images.** The image panel (in *Quick Info* and the *Edit System* sheet) shows the catalogue item's images under the system's own photos, in a strip labelled *Catalogue images*. They are read-only here — click one to open it full size; manage them in the Catalogue.

> The **Quick Info** sidebar shows the catalogue item (as a link) and its supplier in the *Physical Item* block, and the same properties in a compact form — every property, with `(was …)` next to any value a service modified. Use the tab for the full grouped view, the sidebar for an at-a-glance summary.

## Assigning an item

The **Assign Item** action attaches an existing physical item to the currently-selected system.

1. **Open the system in detail view.** In the detail header, expand the **Actions** menu and pick *Assign Item*.

   ![Actions menu in the system detail header (this system already has an item, so it shows Move Item instead of Assign Item)](../images/actions-menu.png)

2. **The Assign Item modal opens** as a wide dialog with two steps.

3. **Step 1 — Select Item.** A searchable, filterable table of systems with available items. Each row is a system that currently holds a physical item. Only rows with an item attached are selectable; the rest appear grayed out.

   `[SCREENSHOT PLACEHOLDER: Assign Item modal Step 1 showing a search bar at top, filter buttons, and a table of systems-with-items where one row is highlighted in orange as the currently selected source]`

4. **Search and filter** to find the right item. The search bar is free-text; the filter buttons offer system type, level, and other facets.

5. **Click a row** to mark it as the source. The row highlights in orange. *Next* enables.

6. **Click *Next*.** The modal advances to the summary.

7. **Step 2 — Summary.** Review the item that will be assigned and the destination system. Confirm.

8. **Confirm.** A toast confirms the assignment. The system's *Physical Item* tab now shows the assigned item; the *Move Item* action becomes available.

> **Note:** "Assign Item" picks an *existing* item already in the system somewhere, sourced from another system. To create a *brand new* item from scratch, you must do that upstream via an order in the Orders module.

## Moving an item

**Move Item** moves the item on the selected system to another system.

1. **Open *Actions* → *Move Item*.** It is only there when the system has an item.

2. **Choose how to move it.** The wizard offers two paths:
   - **Select Destination System for Item** — pick an existing system from a searchable table.
   - **Create New System for Item** — pick a parent and create a new system to hold the item.

   ![Move Item dialog offering Create New System for Item or Select Destination System for Item](../images/move-item-dialog.png)

3. **Follow the steps.** If the destination already has an item of its own, the wizard asks where that item should go, since a system holds only one item.

4. **Check the *Summary*** and confirm. The source and destination update.

`[VIDEO PLACEHOLDER: 45s — open Actions on a system that has an item, click Move Item, choose Select Destination System for Item, pick a destination that has its own item, choose where that item goes, confirm the summary]`

## What carries over on a move

When an item is moved:

- ✅ **Identity** preserved — it is the same item, not a copy.
- ✅ **EUN, serial number, notes, condition status, item usage** all carry over.
- ✅ **Service history** preserved.
- ✅ The catalogue item the physical item is based on is unchanged.

Only the *which system holds this item* assignment changes.

## Tips & gotchas

- **You cannot create new items here.** Assignment picks from items that already exist in the system somewhere. New items come from orders.
- **The 1:0..1 cardinality is enforced** — you cannot stack two items onto one system. Moving onto a system that has an item lets you decide where that item goes.
- **Service history travels with the item**, not with the system. If you move an item, the destination system's *History* timeline picks up the move event; the item's services stay attached to the item itself (see *Orders & services* on the *Physical Item* tab).
- **Filter by EUN or serial number** in the leaves panel ([Searching and filtering](./searching-and-filtering.md)) when you're trying to track down which system currently holds a specific piece of hardware.
- **Item Usage and Condition Status are editable** directly on the *Physical Item* tab. After a move you may want to update them to reflect the item's new placement.
- **Use the *Use Spare* flow when the move is a spare-part swap** — that path moves both items at once and routes the old one toward the nearest *Trash* system automatically. See [Managing spare parts](./managing-spare-parts.md). The action lives on the *Spare Parts* tab; it is not yet available in production.

## Related

- [Managing spare parts](./managing-spare-parts.md) — for the structured swap flow that handles items + relationships in one step.
- [Editing system details](./editing-system-details.md) — for system-level fields that influence item placement.
- [Viewing change history](./viewing-change-history.md) — item assignment and move events appear under *Item Changes* and *Item Moves*; inline edits to the item's fields (serial number, usage, condition, notes) appear in the system's history too.
- Catalogue and Orders modules → see [user guide index](../../README.md).
