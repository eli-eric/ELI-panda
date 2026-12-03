# Resolving move errors

## What this is for

Understand the messages you can get while moving a system, and what to do about each one.

## Who can do this

✏️ **Editor** — requires the `systems-edit` role (the page is not available without it).

See [Access & Responsibilities](../README.md#access--responsibilities) for what these personas mean.

## Prerequisites

- You are on **Systems → Moving** and got an error toast, or want to know the rules first.
- See [Key concepts](../README.md#key-concepts) for *source* and *target*.

## The errors

### 1. Dropped on itself or on something beneath it

**What you see.** The dialog does not open, and a toast says:

> *System cannot be moved under itself or its sub-systems*

**Why.** Every system has exactly one parent. Putting a system under itself, or under one of its own subsystems, would create a loop.

**What to do.**
- **Pick another target.** Hover the target's name to see its path; if the system you are moving appears in it, that target is not allowed.
- **Swapping parent and child?** Move the child out to a neutral place first, then move the former parent under it.

`[SCREENSHOT PLACEHOLDER: error toast "System cannot be moved under itself or its sub-systems" over the two tables]`

### 2. *Failed to update system: …*

**What you see.** After **Save**, a toast starting with *Failed to update system:* followed by the reason.

**Why.** Saving the changed fields failed (for example a connection problem or an expired session). The system was **not** moved.

**What to do.** Read the reason, reload the page, and drag again. If it keeps failing, edit the fields in the Systems Explorer first and then move without changes.

### 3. *Failed to move system: …*

**What you see.** After **Save**, a toast starting with *Failed to move system:* followed by the reason.

**Why.** The field changes were already saved, but the move itself failed — for example because someone else moved or deleted the system in the meantime.

**What to do.** Reload the page and check where the system is now. Your field changes are kept; drag again to retry the move.

## Tips & gotchas

- **Field changes and the move are saved separately.** If the move fails, changed fields stay changed.
- **Path tooltip.** Hovering a system's name shows its full path — the quickest way to check a target.
- **A refused drop changes nothing.** The toast is the only effect.

## Related

- [Moving a system to a new parent](./moving-a-system.md)
- *Navigating the tree* and *Editing system details* → see the [Systems Explorer](../../systemHierarchy/README.md) module.
- [Systems Multi-Move](../../systemsMultiMove/README.md)
