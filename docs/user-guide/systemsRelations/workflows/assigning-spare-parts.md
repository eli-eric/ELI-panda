# Assigning spare parts

## What this is for

Mark one system as a *spare* for another by creating an **Is Spare For** relationship. Spare assignments drive the spare-parts coverage shown across the app (the *SP Coverage* columns, the red rows, the *Spare Parts* tab), so getting them right here makes those signals trustworthy.

It is the same flow as [Assigning relationships in bulk](./assigning-relationships-in-bulk.md), plus a check on part numbers and system types.

## Who can do this

✏️ **Editor** — requires the `systems-edit` role.

See [Access & Responsibilities](../README.md#access--responsibilities) for what these personas mean.

## Prerequisites

- You are on **Systems → System Relations**, or you clicked **Assign Spares** in a system's *Actions* menu in the [Systems Explorer](../../systemHierarchy/README.md) (see the tip below).
- The spares exist as systems of their own. A spare is a separate system, not a copy of the one it covers.
- One spare can cover several systems, and one system can have several spares.

## Steps

1. **Narrow the left (*Source Systems*) table to the spares.** Typical filters:
   - the same *Part Number* or *Catalogue Name* as the systems to cover;
   - a stock *Location*;
   - *System Level* *Subsystems and parts*.

   `[SCREENSHOT PLACEHOLDER: Source Systems table filtered to spare units, three rows ticked, with the Part Number and Spare Parts Coverage columns visible]`

2. **Narrow the right (*Target Systems*) table to the systems they should cover.** Usually the same part number.

3. **Tick sources and targets.** A system ticked on one side is disabled on the other.

4. **Keep *Is Spare For*** in the *Relationship Type* dropdown (it is the default).

5. **Click *Assign Relationship*.**

6. **Answer the warning if one appears.** The app checks that each selected spare shares a **part number** and a **system type** with at least one selected target. If not, a **Warning** asks:
   - *Are you sure you want to continue? The Part Numbers do not match.*
   - *Are you sure you want to continue? The system types do not match.*
   - *Are you sure you want to continue? The Part Numbers and System Types do not match.*

   Click **Cancel** to fix the selection, or **Continue** to create the links anyway (for example, a more capable unit covering a simpler one).

   `[SCREENSHOT PLACEHOLDER: Warning dialog "Are you sure you want to continue? The Part Numbers do not match." with Cancel and Continue buttons]`

7. **Read the toasts:** *Relationships created: N*, and *Skipped: N* if some pairs already existed.

8. **Check coverage.** The *Spare Parts Coverage* column on the targets updates; rows that still lack spares stay red. Open a target in the Systems Explorer and look at its *Spare Parts* tab to see every spare.

`[VIDEO PLACEHOLDER: 45s — filter sources to spare stock → filter targets to systems with the same part number → tick both sides → Is Spare For → Assign Relationship → Continue on the part-number warning → toast "Relationships created: 4" → open a target's Spare Parts tab]`

## What gets created / changed

**✅ Created:**
- One *Is Spare For* link per source × target pair.
- The coverage of each target is recalculated.
- The spare shows on the target's *Spare Parts* tab, and the target on the spare's *Spare For* tab.

**❌ Not affected:**
- The **required** number of spares. Set it per system with **Set Minimal Spares** in the *Actions* menu of the Systems Explorer detail.
- Physical items. Assigning a spare moves nothing — using a spare is a separate step (see *Managing spare parts* in the [Systems Explorer](../../systemHierarchy/README.md)).

## Limitations

- **The warning can be overridden.** Mismatches only warn.
- **Over-assigning is allowed.** Nothing stops coverage going above 100%.
- **Removal is one link at a time,** in the Systems Explorer — see [Inspecting and removing relationships](./inspecting-and-removing.md).

## Tips & gotchas

- **Start from the system.** In the Systems Explorer, open the system that needs spares and choose **Actions → Assign Spares**. This page opens with the system already ticked as the target, and the source table pre-filtered to items with the same part number from the same technology unit.
- **Many spares to one target** is the normal way to raise a system's coverage.
- **Still red after assigning?** The required count is higher than the linked spares. Add spares, or correct the requirement with **Set Minimal Spares**.
- **Find under-covered systems first** with the *Spare Parts Coverage* filter on the target table.

## Related

- [Assigning relationships in bulk](./assigning-relationships-in-bulk.md)
- [Inspecting and removing relationships](./inspecting-and-removing.md)
- *Managing spare parts* on a single system → see the [Systems Explorer](../../systemHierarchy/README.md) module.
