# Exporting systems to CSV

## What this is for

Download the current list of systems as a CSV file — for offline review, a spreadsheet analysis, or a status report. The export uses the same search and filters as the table.

## Who can do this

👁️ All personas — anyone with `systems-view`.

See [Access & Responsibilities](../README.md#access--responsibilities) for what these personas mean.

## Prerequisites

- You are on **Systems → Overview**.
- You have applied the search and filters you want — see [Searching and filtering the overview](./searching-and-filtering.md). Without filters you export every system.

## Steps

1. **Set up the table** with the search and filters you want in the file.

   `[SCREENSHOT PLACEHOLDER: Systems Overview with a search term and filter chips applied, and the Export CSV button in the toolbar]`

2. **Click *Export CSV*** in the toolbar.

3. **Wait for the download.** The browser saves the file as `systems.csv`. If it fails, a toast says *Failed to export CSV*.

4. **Open the file** in your spreadsheet program.

`[VIDEO PLACEHOLDER: 25s — apply two filters → click Export CSV → systems.csv downloads → open it in a spreadsheet]`

## What gets exported

**✅ Included:**
- Every system matching the search and filters — all pages, not only the one on screen.

**❌ Not included:**
- Images, attachments, history and relationships.
- Subsystems as nested rows — every system is its own flat row.

Which columns the file contains is decided by the server; hiding a column in the table does not remove it from the file.

## Limitations

- **CSV only.**
- **Fixed file name** `systems.csv`. Rename it afterwards if you keep several.
- **Large exports take a moment,** and there is no progress indicator. Keep the page open until the file arrives.

## Tips & gotchas

- **Filter first.** It decides whether the file is useful.
- **Import, don't double-click.** Use your spreadsheet program's import function so codes with leading zeros are not changed into numbers.

## Related

- [Searching and filtering the overview](./searching-and-filtering.md)
- [Opening a system from the overview](./opening-a-system.md)
