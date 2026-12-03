# Assigning relationships in bulk

## What this is for

Create many relationships of the **same type** in one go, between a set of source systems and a set of target systems. Examples:

- *Powered from*: every system in a rack is powered from the same PDU. Sources = the rack's systems, target = the PDU, type *Is Powered From*.
- *Cooled from*: one chiller cools four loops. Sources = the loops, target = the chiller.
- *Provides data to*: one DAQ sends data to several control systems.

Every source is linked to every target. For a single link on one system, see *Managing relationships* in the [Systems Explorer](../../systemHierarchy/README.md).

## Who can do this

✏️ **Editor** — requires the `systems-edit` role (the page is not available without it).

See [Access & Responsibilities](../README.md#access--responsibilities) for what these personas mean.

## Prerequisites

- You are on **Systems → System Relations**.
- You know the sources, the targets, and the relationship type.
- See [Key concepts](../README.md#key-concepts) for which side is the source.

## Steps

1. **Narrow the left table to your sources.** Use search, *Filters* and sorting in the *Source Systems* table. Expand rows to reach subsystems.

   `[SCREENSHOT PLACEHOLDER: Source Systems table with a filter chip above it and two rows ticked]`

2. **Tick the source rows.** The header checkbox ticks every row on the current page.

3. **Narrow the right table to your targets** the same way. The two tables filter independently.

4. **Tick the target rows.** A system already ticked on the left cannot be ticked on the right, and the other way round — its checkbox is disabled.

   `[SCREENSHOT PLACEHOLDER: Target Systems table with one row ticked]`

5. **Pick the *Relationship Type*** in the dropdown next to the button. It starts on *Is Spare For*. The options are *Is Spare For*, *Is Cooled From*, *Is Powered From*, *Is Controlled By*, *Is Interlocked By*, *Provides Data To*, *Directs Beam To* and *Provides Vacuum For*.

6. **Click *Assign Relationship*.** It is enabled once both sides have a selection.
   - **Is Spare For** first checks part numbers and system types and may ask you to confirm — see [Assigning spare parts](./assigning-spare-parts.md).
   - **All other types** are created straight away.

7. **Read the toasts.** *Relationships created: N* reports the new links. If some pairs were not created — usually because the same link already existed — a second toast says *Skipped: N*. Both tables clear their selection.

8. **Check the result** on a system's *Relationships* tab in the Systems Explorer — see [Inspecting and removing relationships](./inspecting-and-removing.md).

`[VIDEO PLACEHOLDER: 40s — filter sources to a zone → tick them all → filter targets to one chiller → tick it → pick Is Cooled From → Assign Relationship → "Relationships created" toast]`

## What gets created

**✅ Created:**
- One relationship of the chosen type for every source × target pair.
- Each link shows on both systems: under *Outbound* on the source and *Inbound* on the target.

**❌ Not affected:**
- The systems themselves.
- Other relationships between the same systems.
- The hierarchy (parent–child structure).

## Limitations

- **One type per click.** Run it again for another type.
- **Existing links are skipped,** not duplicated. The toast gives the count only, not which pairs.
- **A system can't be linked to itself.** Rows ticked on one side are disabled on the other.
- **No "replace".** To change a link's type, delete the old link (see [Inspecting and removing relationships](./inspecting-and-removing.md)) and create the new one.
- **No bulk delete** on this page.

## Tips & gotchas

- **Filter, then select all.** Faster than ticking rows one by one. *Select all* only covers the rows on the current page.
- **Red rows** have spare-parts coverage below 1 — useful targets when assigning spares.
- **Mind the numbers.** 50 sources × 50 targets is 2,500 links. Check both selections before you click.

## Related

- [Assigning spare parts](./assigning-spare-parts.md)
- [Inspecting and removing relationships](./inspecting-and-removing.md)
- *Managing relationships* on a single system → see the [Systems Explorer](../../systemHierarchy/README.md) module.
