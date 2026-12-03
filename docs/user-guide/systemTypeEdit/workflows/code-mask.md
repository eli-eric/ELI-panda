# Understanding the code mask

## What this is for

The **mask** on a system type is the template for generated system codes. When someone clicks **Generate** next to *System Code* on a system's *Detail* tab in the [Systems Explorer](../../systemHierarchy/README.md), the server takes the system's type, reads its mask, fills in the tokens from the system (zone, location, …) and saves the result as the system's code.

This page explains the tokens and how to plan a custom mask. You set the mask on the type in [Managing System Types](./managing-types.md).

## Who can do this

🛡️ **Type Editor** — changing a mask requires `system-types-edit`. Anyone with `system-types-view` can read it.

The generated codes are visible to everyone who can see systems (`systems-view`).

See [Access & Responsibilities](../README.md#access--responsibilities) for what these personas mean.

## Prerequisites

- You know where the mask is set — see [Managing System Types](./managing-types.md).
- See *Editing system details* in the [Systems Explorer](../../systemHierarchy/README.md) for how codes are generated on a system.

## The mask template

A mask is text with tokens in curly braces. Tokens are replaced; everything else (hyphens, letters, dots) is kept as typed.

**Default mask** (pre-filled for new types):

```
{STC}{ZC}-{serial(3)}
```

Type code, zone code, a hyphen, and a 3-digit running number. With type code `TMP` and zone code `01`, generation produces `TMP01-001`, then `TMP01-002`, and so on.

### Tokens

| Token | Replaced with | Example |
|---|---|---|
| `{STC}` | The **code** of the system's type (set on this page). | `TMP` |
| `{ZC}` | The **code** of the system's zone. | `01` |
| `{SZC}` | The sub-zone code, when the system's zone has one. | `03` |
| `{ZN}` | The zone's full **name**. Long — use sparingly. | `L1 laser system` |
| `{LC}` | The **code** of the system's location. | `L.00.01` |
| `{LN}` | The location's **name**. | `HVAC plant room` |
| `{FC}` | The **facility** code. | `B` |
| `{serial(N)}` | The next free running number, padded to *N* digits. Counted separately for each prefix the rest of the mask produces. | `007` |

> ⚠️ **Always include `{serial(N)}`.** A mask without a running number cannot produce unique codes and is refused when generating.

### What the mask cannot use

- The system's parent or position in the tree.
- The system's level.
- The physical item or catalogue item.

A code built from `{LC}` or `{LN}` records where the system was when the code was generated; it does not change if the system moves later.

## When generation runs

Only when someone clicks **Generate** on a system — never automatically on create. *Generate* is disabled until the system has a *System Type*. If a value the mask needs is missing (for example the zone for `{ZC}`), the server refuses and an error toast appears on the *Detail* tab; set the value and try again.

`[SCREENSHOT PLACEHOLDER: Edit System Type dialog for an existing type with the Mask field showing its template]`

## Customising the mask

Edit the *Mask* field in [Managing System Types](./managing-types.md). Patterns that work:

- **Literal prefix:** `FAC-{STC}{ZC}-{serial(3)}` → `FAC-TMP01-007`.
- **No zone:** `{STC}-{serial(4)}` → `TMP-0007`. For types where the zone does not help tell systems apart.
- **Wider number:** `{STC}{ZC}-{serial(5)}` → `TMP01-00007`.

**Decide before codes are generated.** After a mask change, existing systems keep their old codes and new ones follow the new format.

## What gets changed when you edit a mask

**✅ Affected:**
- The next **Generate** on any system of this type.

**❌ Not affected:**
- Codes already generated. They are stored on the system and never recalculated.

## Limitations

- **No preview.** You see the result only after generating a code on a real system.
- **Fixed token list.** Only the tokens in the table above are available.
- **Counters are per prefix.** Two types with the same code and mask share a counter — give each type its own code.

## Tips & gotchas

- **The default fits most types.** Change the mask only for a real reason, such as an existing labelling scheme.
- **Leave room to grow.** `{serial(3)}` runs out after 999 codes per prefix; use `{serial(4)}` if you expect more.
- **Try it on a test system first.** Assign the type to a test system, generate a code, and check it reads well before rolling out.
- **Write down why.** A custom mask doesn't explain itself — note the reason in the team's runbook.

## Related

- [Managing System Types](./managing-types.md)
- [Managing System Type Groups](./managing-groups.md)
- Generating a code on a system → see *Editing system details* in the [Systems Explorer](../../systemHierarchy/README.md) module.
- Zone codes → see the [Zones](../../zones/README.md) module.
