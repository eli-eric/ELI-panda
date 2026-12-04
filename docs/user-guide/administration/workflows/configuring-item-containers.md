# Configuring item containers (Stock and Trash)

## What this is for

Choose the facility's **Stock** and **Trash** systems. When a physical item is taken out of a system, it goes to one of them: each item gets its own small subsystem under the container (named after its catalogue item and EUN). Until a container is configured, the *Stock* / *Trash* choices in the item placement dialog are disabled with a hint.

## Who can do this

🛡️ **Admin** — requires the `admin` role.

See [Access & Responsibilities](../README.md#access--responsibilities) for what these personas mean.

## Prerequisites

- The systems you want to use exist in the facility's hierarchy (create them first, e.g. *Stock* and *Trash* under a technology unit) and **do not hold a physical item** themselves.

## Steps

1. **Open the Administration dashboard** (profile at the bottom of the sidebar → **Administration**) and click the **Item containers** card, or open *Administration → Item containers* in the sidebar.

   `[SCREENSHOT PLACEHOLDER: Item containers page — Stock card with "Main stock (STK)", Change and Clear buttons; Trash card with "Not configured" and a Choose system button; Save at the bottom]`

2. **Each card shows the current system** — name and code — or *Not configured*.

3. **Click *Choose system* / *Change*.** Type at least two characters of the system's name or code and pick it from the list. Only systems without an item are offered, and the other container is not offered (Stock and Trash must differ). The level must allow the per-item subsystems: **Stock** needs a *Key Systems* or *Subsystems and Parts* system, **Trash** a *Technology Unit*, *Key Systems* or *Subsystems and Parts* system. If saving still fails, the error message from the server says why.

4. **Click *Clear*** to un-configure a container (moving items there is then disabled).

5. **Click *Save*.** A toast confirms *Item containers saved*. The Explorer tree and the system detail header now show a **Stock** / **Trash** badge on the chosen systems.

## Tips & gotchas

- **Containers are protected.** A configured container (or any of its ancestors) cannot be deleted, and it never holds an item directly. You can still rename or move it.
- **Trash is reversible.** A trashed item stays a normal item; it can be picked again from *All items* in the item picker (marked *in Trash*).
- **Existing "dumping" systems** (for example an old Trash system) are not migrated automatically. Pick one as the container here; items held directly by it are re-wrapped into per-item subsystems by a one-off script run by the developers.
- The change is recorded in the facility's audit.

## Related

- [Managing physical items](../../systemHierarchy/workflows/managing-physical-items.md) — Move / Replace / Add item and the Stock / Trash destinations.
- [Managing spare parts](../../systemHierarchy/workflows/managing-spare-parts.md) — *Use* a spare sends the replaced item to Stock by default.
