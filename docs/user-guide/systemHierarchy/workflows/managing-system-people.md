# Managing system people

## What this is for

Assign and update the people accountable for a system on the **Persons** tab: the responsible person, the responsible team, the (read-only) owner, plus the *Authorized Operators* and *Maintained By* lists. The responsible person and team also decide who counts as **responsible** for this system and everything beneath it (edits by others are marked in history) — see [Understanding edit permissions](./edit-permissions.md).

## Who can do this

✏️ **Editor** — requires the `systems-edit` role to make changes. Viewers see the tab read-only. Changes made outside your responsibility are marked in history — see [Understanding edit permissions](./edit-permissions.md).

See [Access & Responsibilities](../README.md#access--responsibilities) for what these personas mean.

## Prerequisites

- A system's detail is open on the **Persons** tab (or the *People* section of the *Edit System* sheet).
- You know which employee or team to assign.
- See [Key concepts](../README.md#key-concepts) for terminology (responsible person, responsible team, owner, operators, maintained by).

## Steps

### Single-person fields

The top of the tab shows three single-employee fields. Each saves when you leave the field (*Saving...* → *Saved successfully*).

`[SCREENSHOT PLACEHOLDER: top of the Persons tab showing Responsible Person, Owner (greyed out), and Team (responsible team) as inline combobox fields]`

| Field | Editor | Notes |
|---|---|---|
| **Responsible Person** | searchable combobox (employee codebook) | Single value. The person ultimately accountable for the system. |
| **Owner** | read-only | Computed by the system; not directly editable. |
| **Team** (responsible team) | searchable combobox (team codebook) | Single value. **High-impact field** — see below. |

1. **Set the Responsible Person.** Click the *Responsible Person* field, type to search the employee codebook, pick the result. It saves when you leave the field.

2. **Set the Responsible Team.** Same pattern with the *Team* field. Read the warning below before changing this on an established subtree.

3. **Owner is informational only.** It reflects an ownership computation and cannot be edited from this UI.

> ⚠️ **Changing the responsible team is a high-impact change.**
> The responsible team decides who counts as responsible for this system and everything beneath it. After a change, members of the old team editing that branch get the *not responsible* notice and their edits are marked in history. Tell the new team before you change it.

### Operators and Maintained-By lists

The lower portion of the tab shows two employee lists: **Authorized Operators** and **Maintained By**, each person as a badge. They behave identically, and every change is recorded in the system history.

> **Note:** these lists are hidden for systems at the *Subsystems and parts* level.

`[SCREENSHOT PLACEHOLDER: Authorized Operators and Maintained By rows, each showing 2-3 employee badges with a small trash icon and a "+" add button]`

4. **Add an employee.** Click the **+** button next to the list. A modal opens with a searchable list of employees; employees already on the list are excluded so you cannot add duplicates.

5. **Pick an employee** and click **Save**. The badge appears once the change is saved.

6. **Remove an employee.** Click the trash icon on the badge; the list is saved without that person.

7. **The add and remove controls are hidden** for users without the `systems-edit` role. Read-only users see the assignment list but no add or remove affordances.

`[VIDEO PLACEHOLDER: 30s — open the Persons tab on a key system, change the Responsible Person inline, then click + on Authorized Operators, pick two employees from the modal, remove one of them via its badge trash icon]`

## Tips & gotchas

- **Search the codebook by typing.** All three single-person fields and the operator/maintained-by modals search on free text — type a partial last name to narrow down quickly.
- **Each system has at most one responsible person and one responsible team.** Operators and maintained-by are multi-value lists.
- **The Persons tab feeds the *Quick Info* sidebar** — assignment changes show up there immediately on the right.
- **Operator and maintained-by changes are mid-impact.** They affect day-to-day operation and on-call rotas; mention any change to the affected employees.
- **Lists missing?** Check the level — they are hidden at *Subsystems and parts*.

## Related

- [Editing system details](./editing-system-details.md) — for non-people fields on the Detail tab.
- [Managing relationships](./managing-relationships.md) — engineering links between systems.
- [Viewing change history](./viewing-change-history.md) — all assignment changes (responsible person/team, operators, maintained-by) appear in the system's history feed.
