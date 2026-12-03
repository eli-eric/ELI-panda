# User-guide screenshots

Playwright scripts that capture the screenshots used in `docs/user-guide/<module>/images/`
from a locally running app with real (dev) data.

## Flow

1. **Start the app yourself** (`yarn dev`, port 5001). The scripts never start it.
2. **Log in once:**

   ```sh
   node scripts/docs-screenshots/login.mjs
   ```

   A Chromium window opens on http://localhost:5001. Log in normally; once you leave the login
   page the session is saved to `scripts/docs-screenshots/.auth/state.json` (gitignored — it
   holds your session; never commit it).

3. **Capture:**

   ```sh
   yarn docs:screenshots                    # all shots
   yarn docs:screenshots --only <id>        # one shot (comma list or repeat the flag)
   yarn docs:screenshots --module systems   # shots for one docs/user-guide/<module>
   yarn docs:screenshots --list             # list shot ids and output files
   ```

   Options: `--base-url <url>` (default `http://localhost:5001`, or `DOCS_BASE_URL`),
   `--api-url <url>` (default `http://localhost:50000/v1`, or `DOCS_API_URL`),
   `--scale <1|2>` (device scale factor, default 2), `--headed` (watch it run).

   When the session has expired the script exits with code 2 and prints the login command.

4. **Review the PNGs** and reference them from the markdown as
   `![alt text](./images/<file>.png)` (README) or `![alt text](../images/<file>.png)` (workflow page).

## Defining shots

Shots live in `shots.mjs`. Each one has an `id`, an output `file` (relative to
`docs/user-guide/`), a `url`, optional `steps(page, h)` (clicks, right-clicks, typing),
and an optional `clip` selector (or list of selectors) to crop to. `url` can be a function of
the demo *targets*: `findTargets()` asks the API once per run for suitable systems (one with a
physical item, one with spares, …), so shots don't hard-code data that changes.

Every shot runs in a fresh tab at 1440×900. Before the screenshot the runner waits for network
idle and for skeletons (`[data-slot="skeleton"]`, `.animate-pulse`, `[aria-busy]`) to disappear.
Toasts, the Next.js dev indicator and animations are hidden by injected CSS.

Steps must not save anything: open dialogs and menus, type into fields, but stop before
*Save* / *Create* / *Continue*.
