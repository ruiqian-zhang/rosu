# Contributing to rosu!

## Workflow

1. Branch from an up-to-date `main`, using a prefix that matches the change:
   - `feat/` for new behaviour
   - `fix/` for bug fixes
   - `perf/` for performance work
   - `chore/` for tooling, dependencies and repo structure
   - `docs/` for documentation only
2. Keep each pull request to one change. Split unrelated fixes into separate branches.
3. Open a pull request against `main` and fill in the PR template.
4. CI must pass. It runs `npm ci`, `npm test` and `npm run build`.
5. Open the Vercel preview deployment linked on the PR, and check the change there at the viewports below.
6. Merging to `main` deploys production at https://rosu.ruiqian.dev/. Don't push directly to `main`.

## Commit messages

Follow the style in `git log`:

- The summary is imperative and sentence case, with no trailing period. For example: "Fix first-hit frame drops, remove the old picker and silence the page when hidden".
- Name the user-visible effect rather than the files touched.
- For larger commits, leave a blank line, then add a body of `-` bullets with one change per bullet.

## Code style

- Vanilla ES modules and plain CSS, with no framework. Use relative imports between `src/` folders, such as `../audio/mixer.js`.
- Import bundled assets from `src/assets/` so Vite fingerprints them. Only files that need a fixed URL go in `public/`.
- Keep element IDs in `index.html` in sync with the JavaScript selectors.
- Don't add body- or `:root`-level `:has()` rules. Toggle classes on `body` instead, such as `body.playing`. A body-level `:has()` restyled hundreds of elements on every hit.
- Respect the Animations setting and `prefers-reduced-motion` in new transitions.
- Prettier is configured. Run `npm run format` on files you touch. `npm run format:check` is not enforced in CI yet, so don't reformat unrelated files in a feature PR.

## Viewports to verify

Check every UI change at:

| Viewport | Size |
| --- | --- |
| Desktop | 1920×1080 |
| Phone, portrait | 375×812 |
| Phone, landscape | 812×375 |

Use both pointer and keyboard on desktop, and touch emulation on the phone sizes. Gameplay changes also need a manual play-through. Use circles! Insane by default.

## Tests

- Run `npm test` and `npm run build` before you push.
- Add or update tests in `tests/` when you change pure logic such as chart parsing, judgement, scoring, grades or skin sample resolution.
- UI behaviour has no automated tests. List what you checked by hand in the PR description.

## Never commit

- `.osz` archives or other downloaded beatmap packages
- Secrets, tokens or `.env*` files
- `HANDOFF.md` and `.claude/` (local working notes and agent config)
- `output/` (screenshots, patches and other generated files)
- `docs/perf/data/` (raw perf captures)

Most of these are already in `.gitignore`. Check `git status` before committing anyway.

## Area ownership

Work is split by area. Each area has an owner and a set of files. See [docs/team.md](docs/team.md) before editing shared files such as `src/game/freedom.js` or `src/ui/main.js`.

## Adding a beatmap set

1. Create `src/assets/beatmaps/<set>/` with:
   - the stripped charts, one `.txt` per difficulty. Keep only `[Difficulty]`, the break lines in `[Events]`, `[TimingPoints]` and `[HitObjects]`.
   - the song as an `.mp3`
   - a cover `.jpg` of about 300 KB
2. Import the song and cover at the top of `src/game/freedom.js`.
3. Append an entry to the `beatmaps` table. Don't insert it earlier in the table: circles! at index 1 is the default music, and FREEDOM DiVE at index 0 is the set the `/local-map` route loads.
4. Each difficulty row is `[label, unique score id, objects, AR, circles, sliders, OD, HP, colour, CS, chart path]`. The chart path is `"../assets/beatmaps/<set>/<diff>.txt"`.
5. Take star ratings from rosu-pp-js 4.0.1.
6. Check that every chart parses with `parseChart` from `src/game/chart.js`. Score ids key the local rankings, so they must be unique across all sets.
7. Bundled songs and charts belong to their artists and mappers. Confirm permission before adding a new set, and credit it in the README.

## Assets

- `public/btmc/` holds the original files from the BTMC skin. Keep every filename's exact case. Vercel serves from a case-sensitive filesystem, so a path that only works on Windows breaks in production.
- Don't re-encode or edit the skin files. Add any new artwork under `src/assets/`.

## The dev-only `/local-map` route

In development, `vite.config.js` adds a `/local-map` route. It streams the original FREEDOM DiVE↓ archive (`1074758 xi - FREEDOM DiVE.osz`) from your Downloads folder. The route accepts only loopback requests that carry the `X-Local-Map: 1` header from the same origin. It returns 404 when the archive is missing.

`src/game/freedom.js` checks the archive's SHA-256 against the `beatmaps` entry and falls back to the bundled charts on any mismatch. Production never has this route and always uses the bundled charts.
