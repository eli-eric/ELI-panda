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

![Error toast "System cannot be moved under itself or its sub-systems"](../images/move-error-toast.png)

### 2. The move failed — *… was not moved and no changes were saved*

**What you see.** After **Save**, a toast *System <name> was not moved and no changes were saved:* followed by the reason. The dialog stays open.

**Why.** The move was refused — for example because someone else moved or deleted the system in the meantime, a connection problem, or an expired session. Nothing was changed.

**What to do.** Read the reason, close the dialog, reload the page and check where the system is now. Then drag again.

### 3. Moved, but the fields were not saved — *… but its field changes were not saved*

**What you see.** A toast *System <name> was moved under <new parent>, but its field changes were not saved:* followed by the reason. The dialog closes.

**Why.** The move worked; saving the changed fields afterwards failed.

**What to do.** The system is already in its new place. Open it in the Systems Explorer and apply the field changes there.

## Tips & gotchas

- **The move is saved first, the fields second.** A failed move changes nothing; a failed field save leaves the system moved with its old field values.
- **Path tooltip.** Hovering a system's name shows its full path — the quickest way to check a target.
- **A refused drop changes nothing.** The toast is the only effect.

## Related

- [Moving a system to a new parent](./moving-a-system.md)
- *Navigating the tree* and *Editing system details* → see the [Systems Explorer](../../systemHierarchy/README.md) module.
- [Systems Multi-Move](../../systemsMultiMove/README.md)
