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

- **Data responses** — REST calls to the API (`--api-url`, called directly by the browser) and
  Next.js `/api/*` routes (including `/api/graphql` and the next-auth session) — are fetched,
  deep-walked and rewritten before the app sees them.
- **Fail closed.** A data response that is not JSON (text, CSV, RSC) or does not parse is
  blocked (HTTP 502) and the shot fails with `BLOCKED`. Fetches to any other origin are
  aborted. Empty bodies pass.
- **Deny by default.** Every string is replaced, except:
  - ids (`uid`, `*Uid`, `*Id`), ISO dates and uuids;
  - values under keep keys (`type`, `status`, `action`, `direction`, `systemLevel`,
    `relationshipType`, `roles`, `facility`, `mask`, the API token, …) or enum keys (`*Type`,
    `*Kind`, `*TypeCode`, e.g. `nodeType`, `historyType`). Enum-looking values (`KEY_SYSTEMS`,
    `HVAC`) under any other key are faked;
  - URLs / paths only under `*Url`, `*Href`, `*Src`, `*Image` keys (the images themselves are
    replaced in the browser);
  - UI-vocabulary subtrees: `systemType`, `itemUsage`, `conditionStatus`, `importance`,
    `attribute` / `systemAttribute`, `category` / `catalogueCategory`, `propertyType`;
  - inside catalogue `properties`: the property `name`, `unit`, `type` and `key` (values are faked;
    property group names are faked too);
  - the system-type endpoints and the vocabulary codebooks (`SYSTEM_TYPE`, `SYSTEM_IMPORTANCE`,
    `ITEM_USAGE`, `ITEM_CONDITION_STATUS`, `SYSTEM_ATTRIBUTE`, `CATALOGUE_CATEGORY`) pass
    through unchanged.

  **System types and catalogue categories / property names are kept on purpose** as UI
  vocabulary. People, teams, locations, zones, suppliers, manufacturers, orders, catalogue
  items, codes, EUNs, serial numbers, descriptions and notes are replaced. Codebooks of
  organisational data (`EMPLOYEE`, `TEAM`, `LOCATION`, `ZONE`, `SUB_ZONE`, `SUPPLIER`) get the
  matching kind of fake.
- **Numbers stay real**, except prices and price ranges (`price`, `min`, `max`, …) and numeric
  codes. Counts, coverage and numeric zone/CS numbers are shown as they are.
- **Deterministic, shape-preserving, unique.** Fakes come from a hash of the original, so the
  same entity gets the same fake in every request (`Vacuum Module 42`); codes, EUNs, serial and
  order numbers keep their format with scrambled letters/digits; people become plausible names
  with `@example.com` emails. When two originals would get the same fake, the second gets a
  suffix (`Vacuum Module 42b`), so every fake maps back to exactly one original.
- **Search terms.** Shots only type fake values; the router maps them back to the real value
  (plain, `%20` and `+` encoded) before the request leaves the browser.
- **Images.** Every image that is not an app asset — system, item and catalogue photos,
  thumbnails, avatars, and `/_next/image` unless it optimises a file from the app itself — is
  replaced by a neutral placeholder.
- **Safety net.** A blank page fails the shot. Every replaced original (2+ characters) is
  remembered. Before a PNG is written, the page text, input values, titles, aria labels and
  alt texts are scanned; if any original (whole word) or an email outside `example.com` is
  found, the shot fails with `LEAK` and no file is written. Before checking, whole-word fakes,
  kept vocabulary and UI labels (string literals and JSX text from `src/`, tests and mocks
  excluded) are removed from the text — so "CS" inside the "CS Zone" header is fine, a
  standalone real "CS" is not. Single words used by the fake generators ("Optics") are
  ignored, since a truncated fake can't be removed whole. Any data response that couldn't be
  anonymised fails the shot with `BLOCKED`. `DOCS_DEBUG_LEAKS=1` prints what leaked and where
  (locally — don't paste it anywhere).

When a shot needs data from a new endpoint, check the payload: anything rendered must be
replaced. Extend the keep lists only for values that are safe to publish. Still look through
the PNGs before committing them.

Unit tests: `yarn docs:screenshots:test`.
