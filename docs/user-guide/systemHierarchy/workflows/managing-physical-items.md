# Managing physical items

## What this is for

Attach a concrete piece of hardware (a *physical item*) to the currently-selected system, or move a hardware item from one system to another while preserving its identity, parameters, and service history. Physical items represent the real-world equipment installed against the abstract systems in the hierarchy.

This workflow covers the **Physical Item** tab and the item entries of the **Actions** menu (⋮ in the detail header): **Move item…** and **Replace item…** (shown when the system has an item) and **Add item…** (shown when it is empty).

> 🚧 **Rollout.** Move / Replace / Add item is the new placement flow, behind the feature flag `enableItemPlacementV2` (on in dev/test, off in production until verified). While the flag is off the menu still shows the older **Move Item** / **Assign Item** wizards — see [Legacy wizards](#legacy-wizards-while-the-new-flow-is-off). The same menu also has **Create subsystem** (see [Creating systems](./creating-systems.md)), **Assign Spares** and **Set Minimal Spares** (see [Managing spare parts](./managing-spare-parts.md)).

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

> 💡 **One item per system, and every item is in a system.** A system holds at most one physical item, and an item is never "nowhere": taking it out of a system means moving it to another system, to **Stock** or to **Trash**. To put an item on a system that already has one, the dialog asks where the existing item goes.

> 📦 **Stock and Trash are places.** Each facility has a Stock and a Trash *container system*, chosen by an administrator (see [Item containers](../../administration/workflows/configuring-item-containers.md)). An item sent there gets its own small subsystem under the container (named after the catalogue item and EUN). Trash is reversible — a trashed item can be picked again from *All items*. Containers carry a **Stock** / **Trash** badge in the tree and the detail header.

> The **Physical Item** tab lets you inline-edit the item's key fields — *Serial Number*, *Item Usage*, *Condition Status*, and *Item notes* — and shows what the item is (its catalogue item, supplier and description), its catalogue properties, its orders and services, and its files. Field edits are recorded in the system's change history.

> 💡 **Property values are not edited per item.** A property's value comes from the **catalogue item**, and a **service** recorded on the item can override it (shown as *was …*). To change a value for every item of that type, edit the catalogue item in the [Catalogue Explorer](../../catalogue/README.md); to change it for this one item, add a [service line](../../orders/workflows/adding-service-lines.md) for it on an order. There is no separate per-item value to edit in the system detail.

## Viewing item details and catalogue properties

The **Physical Item** tab is the read/edit surface for the hardware attached to the selected system.

1. **Open the system in detail view and select the *Physical Item* tab.** The top block shows the item's fields:
   - *Eun* — read-only identifier.
   - *Catalogue item* — the catalogue product this item is based on. Click it to open the catalogue item page in a new tab.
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

## Moving, replacing and adding an item

All three actions open the same two-step dialog: **1 · Options**, **2 · Review**. The Review step is the server's exact plan — nothing is written until you press the final button.

`[SCREENSHOT PLACEHOLDER: Actions menu with Move item…, Replace item…, Add item…]`

### Move item… (the item leaves this system)

1. **Open *Actions* → *Move item…*.**
2. **Choose the destination:**
   - **Existing system** — one search picker (name, code, or — by prefix — the EUN, catalogue number or catalogue name of the item it holds). Only valid targets are listed: not this system, not its subsystems, not a Stock/Trash container. Systems that already hold an item are marked *Has item …*.
   - **New system under…** — pick a parent, then name (pre-filled from the catalogue item; leave it empty to use the catalogue item name), level (first allowed level under the parent) and location (pre-filled from the parent; clear it for none). The new system inherits responsible, location and zone from the parent, like *Create subsystem*.
   - **Stock** / **Trash** — the facility's container. Disabled with a hint when not configured, or when the item already sits there.
3. **If the destination already holds an item**, choose where *that* item goes: **Swap (here)** (it comes into this system), **Stock**, **Trash** or **Other system…** (an empty system), and adjust its usage / condition.
4. **Item fields** — *Usage* and *Condition* are pre-filled by destination and always editable:
   - into a regular system → *In System Part* (only when the item is currently *Stock Item* or *Spare Part*),
   - to Stock → usage *Stock Item*,
   - to Trash → condition *Damaged*.
   - A value shown as *Unchanged* is not known here and stays as it is.
5. **This system afterwards** — **Keep empty** (default) or **Delete**. *Delete* is disabled when the system has subsystems or when a swapped item comes back into it.
6. **Next** → Review → **Move**.

> The destination system itself is **never changed** — its name, level, type and responsible stay as they are.

### Replace item… (another item comes into this system)

1. **Open *Actions* → *Replace item…*.**
2. **Pick the new item** in the item picker:
   - tabs **Spares for this system (N)** (first, and default when there are spares), **Stock**, **All items**;
   - search by EUN, serial number, catalogue number or name (searched on the server);
   - every row shows **where the item is now**; items in Trash appear only in *All items*, marked *in Trash*;
   - undelivered order items are hidden until you tick **Show undelivered** (they are marked *Undelivered*).
3. **Current item goes to** — **Stock** (default), **Trash**, **Swap** (into the new item's previous system) or **Other system…**, with its usage / condition. Without a configured Stock the default is Swap; if Swap is not possible either, you choose. Trash is never pre-selected.
4. **The new item's previous system afterwards** — **Keep empty** or **Delete**. An emptied Stock/Trash subsystem is removed automatically.
5. If the new item came from a **spare system**, that system's *spare for* links are released automatically — the Review lists them.
6. **Next** → Review → **Replace**.

### Add item… (this system is empty)

Same item picker as *Replace*, plus *The item's previous system afterwards*. **Next** → Review → **Add**. *Add item…* is not offered on a Stock/Trash container (containers never hold an item directly).

### Review and confirm

The Review lists every item move (`EUN … : System A → System B`), new systems, deleted systems, released spare links and item field changes. If some touched systems are outside your responsibility, they are listed and **one** confirmation covers all of them (see [Understanding edit permissions](./edit-permissions.md)).

`[SCREENSHOT PLACEHOLDER: Review step with moves, new Stock subsystem and an outside-responsibility note]`

After **Confirm** a toast shows progress; you stay on the same system detail and the tree, the end-systems list, the detail and history of every touched system, and the spare tabs refresh. If someone changed one of the systems meanwhile, the toast shows the server's message and the Review refreshes — check it and confirm again.

`[VIDEO PLACEHOLDER: 45s — Replace item with a spare from the Spares tab, current item to Stock, review, confirm]`

## Legacy wizards (while the new flow is off)

### Assign Item (legacy)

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

### Move Item (legacy)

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
- **Spare-part swap = Replace.** *Use* on the *Spare Parts* tab opens *Replace item…* with that spare pre-selected. See [Managing spare parts](./managing-spare-parts.md). (Without the new flow, *Use* opens the older *Use Spare* wizard, not available in production.)
- **Taking an item out** of a system = *Move item…* → *Stock* (or *Trash*).

## Related

- [Managing spare parts](./managing-spare-parts.md) — for the structured swap flow that handles items + relationships in one step.
- [Editing system details](./editing-system-details.md) — for system-level fields that influence item placement.
- [Viewing change history](./viewing-change-history.md) — every touched system logs "Item EUN … (catalogue item) moved in from *A*" / "moved out to *B*" with a link to the other system, filterable under *Item Moves*; inline edits to the item's fields (serial number, usage, condition, notes) appear in the system's history too.
- Catalogue and Orders modules → see [user guide index](../../README.md).
