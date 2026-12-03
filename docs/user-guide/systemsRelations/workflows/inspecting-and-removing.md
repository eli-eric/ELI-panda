# Inspecting and removing relationships

## What this is for

Check what relationships a system has, and remove one that no longer applies (a spare was used elsewhere, a power feed was re-routed, a control link was retired).

The Systems Relations page only **creates** relationships. Checking and removing happen on the system itself in the [Systems Explorer](../../systemHierarchy/README.md), or from the [Systems overview](../../systems/README.md) for spares.

## Who can do this

| Action | Required role |
|---|---|
| View a system's relationships and spares | `systems-view` |
| Remove a relationship or spare link | `systems-edit` |

See [Access & Responsibilities](../README.md#access--responsibilities) for what these personas mean.

## Prerequisites

- You know which system to look at.
- See [Key concepts](../README.md#key-concepts) for the relationship types and directions.

## Steps

### See a system's relationships

1. **Open the system in the Systems Explorer** — from the tree, global search (⌘K / Ctrl+K), or *View Detail* in the overview's row menu.

2. **Find the *Relationships* list.** On wide screens it is in the *Quick Info* sidebar on the right; on smaller screens it is the *Relationships* tab. Links are grouped into **Inbound** and **Outbound**, each with its direction label (for example *Powered from*) and the related system.

   `[SCREENSHOT PLACEHOLDER: Relationships section in the Systems Explorer with Inbound and Outbound groups, direction labels, related system pills and delete icons]`

3. **For a picture,** open the **Graph** tab. See *Managing relationships* in the [Systems Explorer](../../systemHierarchy/README.md).

### See a system's spares from the overview

4. **In the [Systems overview](../../systems/README.md), open the row's ⋮ menu.** It offers **Show Spare Parts (N)** (spares that cover this system) and **Show Spare Parts For (N)** (systems this one is a spare for) when there are any. Each opens a read-only list.

   `[SCREENSHOT PLACEHOLDER: Systems overview row menu open with View Detail, Show Graph, Show Spare Parts (2) and Delete System]`

### Remove a relationship

5. **Click the delete icon** on the row in the *Relationships* list and confirm *Delete this relationship?* The toast shows *Deleting relationship…* → *Relationship deleted*. The link disappears from both systems.

6. **To remove a spare link,** you can also use the trash icon on the system's **Spare Parts** tab (*Remove this spare part?*) or **Spare For** tab (*Remove this designated spare relationship?*). See *Managing spare parts* in the [Systems Explorer](../../systemHierarchy/README.md).

`[VIDEO PLACEHOLDER: 30s — open a system in the Systems Explorer → find an Is Spare For link in Relationships → delete it and confirm → see Spare Coverage drop in Quick Info]`

## What gets removed

**✅ Removed:**
- The one link between the two systems, on both sides.
- For a spare link, the coverage of the covered system is recalculated.

**❌ Not affected:**
- Other links of the same systems.
- The systems, their physical items and their place in the hierarchy.
- History: the removal is recorded on both systems as *removed the link to …*.

## Tips & gotchas

- **Overview lists are read-only.** *Show Spare Parts* and *Show Spare Parts For* only list; remove links in the Systems Explorer.
- **No undo.** Recreate a link with [Assigning relationships in bulk](./assigning-relationships-in-bulk.md).
- **Coverage can turn red.** A system at exactly 100% drops below it when one spare is removed.
- **Already gone?** *Relationship was not found (may have been already deleted)* means someone removed it first.

## Related

- [Assigning relationships in bulk](./assigning-relationships-in-bulk.md)
- [Assigning spare parts](./assigning-spare-parts.md)
- *Managing relationships* and *Managing spare parts* → see the [Systems Explorer](../../systemHierarchy/README.md) module.
