# User-guide screenshots

Playwright scripts that capture the screenshots used in `docs/user-guide/<module>/images/`
from a locally running app connected to the dev stack. The repository and its wiki are
**public**, so every screenshot is anonymised — see [Anonymisation](#anonymisation).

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

## Anonymisation

The app runs against real dev data, but nothing real may appear in a screenshot. `capture.mjs`
routes every request of the browser through `anonymize.mjs`:

- **Data responses** — REST calls to the API (`--api-url`, called directly by the browser),
  Next.js `/api/*` routes including `/api/graphql` and the next-auth session — are fetched,
  deep-walked and rewritten before the app sees them.
- **Deny by default.** Every string is replaced unless its key is structural (`uid`, `*Uid`,
  dates, `type`, `*Type` discriminators such as `nodeType`, `systemLevel`, roles, the API
  token, …), it looks like an enum (`KEY_SYSTEMS`) or an app path, or it sits in a
  UI-vocabulary subtree (`itemUsage`, `conditionStatus`, `importance`, `systemType`, catalogue
  categories, property groups and properties, …). Teams, people, locations, zones, suppliers
  and manufacturers are organisational data and are replaced. **System types and catalogue
  categories/properties are deliberately kept** as UI vocabulary; the system-type endpoints
  and vocabulary codebooks pass through unchanged.
- **Deterministic and shape-preserving.** Fakes come from a hash of the original: the same
  system always gets the same fake name (`Vacuum Module 42`); codes, EUNs, serial and order
  numbers keep their format with scrambled letters/digits; people become plausible names with
  `@example.com` emails; prices stay numbers.
- **Search terms.** Shots only type fake values; the router maps them back to the real value
  before the request leaves the browser, so searches still return results.
- **Images.** Every image that is not an app asset (`/_next/…`, icons) — system, item and
  catalogue photos, thumbnails, avatars — is replaced by a neutral placeholder.
- **Safety net.** A blank page fails the shot (a crashed app would otherwise pass the leak
  check). Every original that was replaced is remembered. Before a PNG is written, the
  page text, input values, titles, aria labels and alt texts are scanned; if any original (or an
  email outside `example.com`) is found, the shot fails with `LEAK` and no file is written.
  Fake values, kept vocabulary and EN UI labels are ignored by the check. Set
  `DOCS_DEBUG_LEAKS=1` to print what leaked and where (locally — don't paste it anywhere).

When a shot needs data from a new endpoint, check the payload: anything rendered must be
replaced. Extend `KEEP_KEYS` / `VOCABULARY_KEYS` only for values that are safe to publish.
Still look through the PNGs before committing them.

Unit tests: `yarn docs:screenshots:test`.
