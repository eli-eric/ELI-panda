# Understanding edit permissions

## What this is for

Editing a system needs the `systems-edit` role. On top of that, every system has people **responsible** for it. If you edit a system you are not responsible for, the app does not stop you: it shows a notice, and your change is marked in the system's history as made *outside responsibility*. This page explains who counts as responsible, what you see, and where the mark shows up.

## Who can do this

✏️ **Editors with `systems-edit`** can edit any system. Without the role, fields are read-only and edit actions are disabled.

You count as **responsible** for a system when any of these is true:

- You are its **responsible person**.
- You are a member of its **responsible team**.
- You are responsible (person or team) for a system **above it** in the hierarchy — responsibility flows down to subsystems.
- You are an **admin**.
- The system and all of its ancestors have **no** responsible person or team at all.

See [Access & Responsibilities](../README.md#access--responsibilities) for what the personas mean.

## Prerequisites

- You have a system open in the Systems Explorer, or in the *Edit System* sheet.
- See [Key concepts](../README.md#key-concepts) for *responsible person* and *responsible team*.

## Steps

1. **Open the system.** Select it in the Systems Explorer, or open the *Edit System* sheet from the [Systems Overview](../../systems/README.md).

2. **Check the notice at the top.** If you are not responsible, an amber banner reads *You're not responsible for this system.* with *You can still edit it — your changes are marked in history as made outside your responsibility.* Hover the info icon to see who is responsible. When nobody is assigned, the banner adds *No responsible person is set for this system.*

   `[SCREENSHOT PLACEHOLDER: system detail with the "You're not responsible for this system." banner under the header and the info-icon tooltip listing the responsible people]`

3. **Edit as usual.** Your change is saved and marked.

4. **See it in the history.** On the **History** tab, the entry carries an amber *Outside responsibility* badge next to your name.

> 🧪 **Test environments only:** there the banner says *You can still edit it — you will be asked to confirm once, and your changes are marked in history.* Your first change to the system opens a warning — *You are not responsible for this system (responsible: <names>). Your change will be recorded as made outside your responsibility. Do you want to continue?* **Continue** saves and the app does not ask again for that system until you reload the page; **Cancel** discards the change. Production does not ask.
>
> `[SCREENSHOT PLACEHOLDER: the outside-responsibility warning dialog with Cancel and Continue buttons]`

`[VIDEO PLACEHOLDER: 30s — open a system you're not responsible for, see the banner, hover the info icon, edit the description, then open History and point at the "Outside responsibility" badge]`

## Which actions are marked

| Action | Marked *Outside responsibility* (and confirmed in test environments) |
|---|---|
| Editing fields — detail, people, physical item, system code generate / release | ✅ |
| **Create subsystem** | ✅ — checked against the **parent** |
| **Convert to folder** / **Convert to leaf** | ✅ |
| **Delete System** | ✅ — the note is added to the normal delete confirmation |
| Copy / paste | ❌ |
| Removing relationships or spare links | ❌ |
| Uploading or deleting images and attachments | ❌ |

## Tips & gotchas

- **Responsibility is per system.** Being responsible for a parent covers its subsystems; being outside it for one system says nothing about its siblings.
- **Someone else may change the system at the same time.** Then your save is rejected with *Someone else changed this system in the meantime. The latest data was loaded — please repeat your change.* Apply your change again.
- **"Couldn't verify" is not a refusal.** *Could not verify your responsibility for this system.* means a temporary problem; editing stays available and the server still records responsibility. Click **Retry** to refresh the banner.
- **The same rules apply everywhere** — the *Edit System* sheet opened from the [Systems Overview](../../systems/README.md), the [Control Systems](../../controlSystems/README.md) code list, the facility layout, or a graph node.

## Related

- [Editing system details](./editing-system-details.md) — the fields you edit.
- [Managing system people](./managing-system-people.md) — set the responsible person and team.
- [Viewing change history](./viewing-change-history.md) — where the *Outside responsibility* badge shows.
- [Creating systems](./creating-systems.md) and [Deleting systems](./deleting-systems.md).
