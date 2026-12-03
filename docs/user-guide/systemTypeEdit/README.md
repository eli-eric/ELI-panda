# System Type Edit

System Type Edit is where the **list of system types** is maintained: the vocabulary of "what kinds of system exist at the facility". Every system in the [Systems Explorer](../systemHierarchy/README.md) can carry a *system type*; the type is used for filtering and for generating system codes. The list has two levels: **System Type Groups** (broad buckets such as *Vacuum* or *Diagnostics*) and the **System Types** inside each group (specific kinds such as *Ion Gauge* or *Beam Position Monitor*).

When a new class of hardware arrives, it starts here as a new system type.

![System Type Edit page with the System Type Groups and System Types panels](./images/type-edit-page.png)

## Access & Responsibilities

**Today's reality:**
- `system-types-view` — open the page and browse groups and types. You can open a type's *Edit Type* dialog to read its code and mask, but every field is read-only.
- `system-types-edit` — add, rename and delete groups; add, edit and delete types.
- The `admin` role alone does not open this page, and the server accepts group and type changes only with `system-types-edit`. Admins who manage the list need that role too.

**Personas (today):**

| Persona | Role(s) | Can do |
|---|---|---|
| 👁️ **Viewer** | `system-types-view` | Browse groups, select a group to see its types, read each type's code, mask and system attribute |
| 🛡️ **Type Editor** | `system-types-edit` | Everything a Viewer can do, plus add, rename and delete groups, and add, edit and delete types |

> ℹ️ The sidebar entry **Systems → System Type Edit** is shown to users with `system-types-view` or `system-types-edit`. It sits in the *Systems* group, which needs `systems-view`; without it, open the page directly at `/system/type-edit`. The group and type lists are also read with `systems-view`, so in practice you need that role too.

## Key concepts

- **System Type Group** — a top-level bucket with just a *name*. Groups keep the type picker on a system browsable.
- **System Type** — a specific kind of system. It belongs to one group and has a *name*, a short *code*, a code *mask*, and an optional *system attribute*.
- **Code** — a short identifier for the type (a few letters or digits). It is inserted into the mask when a system code is generated.
- **Mask** — the template for generated system codes. The default `{STC}{ZC}-{serial(3)}` means: type code, zone code, a hyphen, then a 3-digit running number. See [Understanding the code mask](./workflows/code-mask.md).
- **System Attribute** — an optional value from the *System Attribute* codebook linked to the type.
- **System code generation** — happens on a system's *Detail* tab with the **Gen** (generate) button (see *Editing system details* in the [Systems Explorer](../systemHierarchy/README.md)). This page defines the template; the Systems Explorer applies it.

## Layout

Two panels side by side (stacked on small screens):

- **Left — *System Type Groups*.** Subtitle *Manage groups for organizing system types*, the **Add Group** button, and the list of groups. Click a group to load its types; the selected group is highlighted. Type Editors see a **⋮** menu on each group with **Edit Group** and **Delete Group**.
- **Right — *System Types*.** Until you pick a group it reads *Select a group from the left panel to view system types.* Once a group is selected, it lists the group's types (name with the code underneath) and enables **Add Type**. Each type has a **⋮** menu with **Edit Type** and, for Type Editors, **Delete Type**. An empty group shows *No system types found in this group. Add the first system type.*

![System Type Edit with a group selected and the menu open on a type](./images/type-edit-type-menu.png)

## Common workflows

- [Managing System Type Groups](./workflows/managing-groups.md) — add and rename groups.
- [Managing System Types](./workflows/managing-types.md) — add, edit and delete the types in a group; set the *code*, *mask* and *system attribute*.
- [Understanding the code mask](./workflows/code-mask.md) — what the mask tokens mean and how they become a system code.

Where types are *used* — picking a type for a system, generating its code — see *Editing system details* in the [Systems Explorer](../systemHierarchy/README.md).

## Coming soon

Nothing announced for this module.

`[VIDEO PLACEHOLDER: 60s end-to-end — open System Type Edit → Add Group → name it → select the new group → Add Type → fill name + code, keep the default mask → Save → open a system in the Systems Explorer → assign the new type → Generate the system code]`

## Data model reference

> 🔧 *This section is for engineers reading the docs in the repo. The wiki generator strips it.*
>
> The module is REST-backed. Groups: `GET /system/system-type-groups`, `POST /system/system-type-group`, `PUT /system/system-type-group/{uid}`. Types: `GET /system/system-type-group/{uid}/system-types`, `POST /system/system-type-group/{uid}/system-type`, `PUT /system/system-type-group/{groupUid}/system-type/{typeUid}`, `DELETE /system/system-type/{uid}`. Group delete: `DELETE /system/system-type-group/{uid}` — the app refuses a group that still has types; the server answers 409 when it still holds types. Code generation and mask parsing happen in the backend.

## Language

This documentation reflects the English UI. The app currently ships English translations only; Hungarian is planned for ELI ALPS but not on the immediate roadmap.
