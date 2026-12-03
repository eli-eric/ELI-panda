# Managing System Type Groups

## What this is for

Groups are the top level of the system-type list: broad buckets that keep related types together. Add a group when a new area of hardware appears (a new diagnostics bench, a new control family), rename one whose name has become misleading, or delete one that is no longer needed.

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

   ![Add Group dialog with the Name field](../images/add-group-dialog.png)

3. **Click *Save*.** The dialog closes, the list refreshes and a toast says *Group was created.* If saving fails you see *Failed to create group.* and the dialog closes; open it again to retry.

### Rename a group

1. **Open the ⋮ menu** on the group row and choose **Edit Group**.

   ![Group row menu with Edit Group and Delete Group](../images/group-menu.png)

2. **Change the *Name*** in the **Edit System Type Group** dialog and click **Save**. A toast confirms *<name> was updated.*

### Delete a group

1. **Open the ⋮ menu** on the group row and choose **Delete Group**.
2. **Confirm** *Are you sure you want to delete <name>?* with **Continue**. The toast shows *Deleting group...* → *Group <name> was deleted.*

A group that still contains system types is **not** deleted: you see *Group <name> contains N system types — move or delete them first.* Delete its types first (see [Managing System Types](./managing-types.md)), then delete the group.

`[VIDEO PLACEHOLDER: 20s — Add Group with a new name → Save → select the new group and see the empty System Types panel → Edit Group to rename it → Save → Delete Group on a group that still has types shows the "contains N system types" toast]`

## What gets changed

**✅ Affected:**
- The group's name, everywhere the group is shown, or the group itself when deleted.

**❌ Not affected:**
- Which type each system has. Renaming a group does not change system assignments.
- System codes.

## Limitations

- **Name only.** A group has no other fields.
- **Only empty groups can be deleted.** Delete the types first; types cannot be moved to another group.
- **No reordering.** Groups appear in the order the server returns them.
- **Types cannot change group.** A type stays in the group it was created in.

## Tips & gotchas

- **Keep names short.** They show up in pickers and filters across the app.
- **Plan before adding many.** Agree on the group structure first; types cannot be moved between groups later.

## Related

- [Managing System Types](./managing-types.md)
- [Understanding the code mask](./code-mask.md)
- Assigning a type to a system → see *Editing system details* in the [Systems Explorer](../../systemHierarchy/README.md) module.
