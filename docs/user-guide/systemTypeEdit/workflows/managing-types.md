# Managing System Types

## What this is for

Add and maintain the system types that systems can be assigned. A type has a *name* (shown in pickers), a short *code* and a *mask* (both used to generate system codes), and an optional *system attribute*.

Use this page when a new class of hardware needs its own type, or when the code format for a type needs to change for systems coded from now on.

## Who can do this

🛡️ **Type Editor** — requires the `system-types-edit` role.

Viewers can open **Edit Type** to read a type's fields, but the fields and **Save** are disabled. **Add Type** is disabled and **Delete Type** is hidden.

See [Access & Responsibilities](../README.md#access--responsibilities) for what these personas mean.

## Prerequisites

- You are on **System Type Edit**.
- The group for the type already exists — see [Managing System Type Groups](./managing-groups.md).
- See [Key concepts](../README.md#key-concepts) for terminology.

## Steps

### Add a type

1. **Select the group** in the left panel. The right panel lists its types (or *No system types found in this group. Add the first system type.*).

2. **Click *Add Type*.** The **Add System Type** dialog opens. The button stays disabled until a group is selected.

3. **Fill in the fields:**

   | Field | Notes |
   |---|---|
   | **Name** | The label users see in pickers, filters and tables. |
   | **Code** | Short identifier, inserted into the mask as `{STC}`. Keep it stable. |
   | **Mask** | Code template. Pre-filled with `{STC}{ZC}-{serial(3)}`. See [Understanding the code mask](./code-mask.md). |
   | **System Attribute** | Optional. Pick a value or leave *Select System Attribute*. |

   The dialog does not check the fields before saving — make sure *Name*, *Code* and *Mask* are filled in.

   `[SCREENSHOT PLACEHOLDER: Add System Type dialog with Name, Code, Mask (default template) and System Attribute fields, Cancel and Save buttons]`

4. **Click *Save*.** The dialog closes, the list refreshes and a toast says *System Type was created.* (or *Failed to create SystemType.* on error).

### Edit a type

1. **Select the group**, open the **⋮** menu on the type row and choose **Edit Type**.

   `[SCREENSHOT PLACEHOLDER: ⋮ menu open on a type row with Edit Type and Delete Type]`

2. **Change the fields** in the **Edit System Type** dialog and click **Save**. A toast confirms *<name> was updated.*

### Delete a type

1. **Open the ⋮ menu** on the type row and choose **Delete Type**.
2. **Confirm** the *Are you sure you want to delete <name>?* warning with **Continue**. A toast confirms *<name> was deleted.*

`[VIDEO PLACEHOLDER: 40s — select a group → Add Type with name + code, keep the default mask → Save → Edit Type to set a System Attribute → Save → Delete Type and confirm]`

## What gets changed

**✅ Affected:**
- The type's name, code, mask and system attribute.
- Codes generated **from now on** for systems of this type.

**❌ Not affected:**
- System codes already generated. Changing the *code* or *mask* does not renumber existing systems.
- The group.

## Limitations

- **No moving between groups.** To re-classify, create the type in the other group and reassign the systems.
- **No preview.** The dialog shows the mask as text; you see the result only when you generate a code on a system.
- **No input checks.** Empty or unusual codes and masks are not caught by the dialog.

## Tips & gotchas

- **Pick the code carefully.** Once systems have codes built from it, a new code makes old and new codes look different.
- **Check before deleting.** Filter the [Systems overview](../../systems/workflows/searching-and-filtering.md) by *System Type* to see whether any system still uses the type. What happens to those systems after the type is deleted is decided by the server and is not shown in the UI.
- **Keep the list lean.** A stale or misleading type is worse than a missing one.

## Related

- [Managing System Type Groups](./managing-groups.md)
- [Understanding the code mask](./code-mask.md)
- Assigning a type to a system → see *Editing system details* in the [Systems Explorer](../../systemHierarchy/README.md) module.
