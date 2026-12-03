# Managing System Type Groups

## What this is for

Groups are the top level of the system-type list: broad buckets that keep related types together. Add a group when a new area of hardware appears (a new diagnostics bench, a new control family), or rename one whose name has become misleading.

Groups do not affect system codes. Codes come from the *code* and *mask* on each type.

## Who can do this

🛡️ **Type Editor** — requires the `system-types-edit` role.

Viewers see the group list, but **Add Group** is disabled and the **⋮** menu on each group is hidden.

See [Access & Responsibilities](../README.md#access--responsibilities) for what these personas mean.

## Prerequisites

- You are on **System Type Edit** (sidebar **Systems → System Type Edit**, or `/system/type-edit`).
- See [Key concepts](../README.md#key-concepts) for *group*, *type* and *mask*.

## Steps

### Add a group

1. **Click *Add Group*** at the top of the *System Type Groups* panel. The **Add Group** dialog opens.

2. **Enter a *Name*.** It is the only field. Pick a label that reads well in the system-type picker.

   `[SCREENSHOT PLACEHOLDER: Add Group dialog with the Name field filled in, Cancel and Save buttons]`

3. **Click *Save*.** The dialog closes, the list refreshes and a toast says *Group was created.* If saving fails you see *Failed to create group.* and the dialog closes; open it again to retry.

### Rename a group

1. **Open the ⋮ menu** on the group row and choose **Edit Group**.

   `[SCREENSHOT PLACEHOLDER: ⋮ menu open on a group row with Edit Group and Delete Group]`

2. **Change the *Name*** in the **Edit System Type Group** dialog and click **Save**. A toast confirms *<name> was updated.*

### Delete a group

**Delete Group** is in the same ⋮ menu and asks *Are you sure you want to delete <name>?* Today, confirming does **not** delete the group — nothing changes. If you need a group removed, ask an administrator.

`[VIDEO PLACEHOLDER: 20s — Add Group with a new name → Save → select the new group and see the empty System Types panel → Edit Group to rename it → Save]`

## What gets changed

**✅ Affected:**
- The group's name, everywhere the group is shown.

**❌ Not affected:**
- Which type each system has. Renaming a group does not change system assignments.
- System codes.

## Limitations

- **Name only.** A group has no other fields.
- **No deleting.** See [Delete a group](#delete-a-group).
- **No reordering.** Groups appear in the order the server returns them.
- **Types cannot change group.** A type stays in the group it was created in.

## Tips & gotchas

- **Keep names short.** They show up in pickers and filters across the app.
- **Plan before adding many.** Agree on the group structure first; types cannot be moved between groups later.

## Related

- [Managing System Types](./managing-types.md)
- [Understanding the code mask](./code-mask.md)
- Assigning a type to a system → see *Editing system details* in the [Systems Explorer](../../systemHierarchy/README.md) module.
