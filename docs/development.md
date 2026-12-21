# Developing rosu!

## Setup

Use Node.js 22.12 or newer with npm. From the repository root:

```sh
npm ci
npm run dev
```

Open the URL Vite prints (port 5173 unless it is taken). Preferences, favourites, rankings and replays are stored in `localStorage`, so they belong to that origin: `localhost` and `127.0.0.1` keep separate data.

No secrets or environment variables are needed. The dev server also serves `/api/osu` from [`api/osu.mjs`](../api/osu.mjs), so the profile rank works locally.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Vite dev server, with `/api/osu` and the dev-only `/local-map` route |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve `dist/` locally, with `/api/osu` mounted. Use it to check a build before opening a PR. |
| `npm test` | Unit tests: `node --test tests/*.test.js` |
| `npm run format` | Format with Prettier |
| `npm run format:check` | Check formatting. Not enforced in CI yet. |

## Where things live

| Area | Files |
| --- | --- |
| App shell | `index.html`: intro, menu, header, selector, dialogs, side panels and media controls. Keep element IDs in sync with the JavaScript selectors. |
| Screens, navigation, settings | `src/ui/main.js` (entry point), `src/ui/menu.js`, `src/ui/pages.js` (portfolio copy: résumé, profile, contact), `src/ui/ambience.js`, `src/ui/cursor-trail.js` |
| Global styles | `src/styles/style.css`, `src/styles/mobile.css` (phone layouts), `src/styles/motion.css` (entrance animations), `src/styles/controls.css` (mixer, pause and other controls) |
| Selector | `src/selector/selector-motion.js` (arc, centring, folds, fast-scroll), `src/selector/selector.js` (details, tabs), `src/selector/selector-background.js` (cover crossfade), `src/selector/ranking.js` (leaderboard) |
| Projects | `src/selector/project-data.js` (records and fields), `src/selector/project-images.js`, `src/selector/project-panel.js` (project sheet), images in `src/assets/projects/` |
| Gameplay | `src/game/freedom.js` (the `beatmaps` table, playback, input, frame loop, preview music), `src/game/preparation.js`, `src/game/playfield.js` (canvas rendering), `src/game/chart.js` (parsing, samples), `src/game/judgement.js`, `src/game/grades.js`, `src/game/mods.js`, `src/game/results.js`, `src/game/replays.js` |
| BTMC skin | `src/game/skin.js` (loading), `src/game/skin-hud.js/css` (score, health, Skip), `src/game/skin-cursor.js`, with the original files in `public/btmc/` |
| Audio | `src/audio/music.js` (master volume, mute), `src/audio/mixer.js` (levels), `src/audio/sounds.js` (UI cues), `src/audio/gameplay-audio.js` (hit samples), `src/audio/lifecycle.js` (pause and resume when the page is hidden) |
| Bundled beatmaps | `src/assets/beatmaps/`: FREEDOM DiVE↓ at the folder root, other sets in subfolders (`circles/`, `bigblack/`, `snowhalation/`) |
| Profile rank | `api/osu.mjs`: a Vercel function in production, mounted by `vite.config.js` in dev and preview |
| Tests | `tests/*.test.js` |

Ownership of each area is in [team.md](team.md).

## The dev-only `/local-map` route

`vite.config.js` adds `/local-map` to the dev server only. It streams `1074758 xi - FREEDOM DiVE.osz` from your Downloads folder, and only answers loopback, same-origin requests with an `X-Local-Map: 1` header. When the archive is missing it returns 404.

On `localhost` or `127.0.0.1` in dev, `src/game/freedom.js` fetches it when FREEDOM DiVE↓ is prepared. It checks the SHA-256 against the `beatmaps` entry and plays the original files on a match. Otherwise it falls back to the bundled charts. Production builds don't include this path. Never commit the `.osz`.

## Performance scripts

[`docs/perf/`](perf/) holds the gameplay frame-pacing and clock benchmark. Raw captures go to `docs/perf/data/`, which is gitignored. The scripts drive the production build:

```sh
npm run build
npm run preview -- --host 127.0.0.1 --port 5192 --strictPort
```

Then, in a second terminal:

```sh
# Chrome (or pass "msedge" as the 4th argument). Uses playwright-core from node_modules.
node docs/perf/run-chrome.mjs http://127.0.0.1:5192/ "Insane" docs/perf/data/cr-insane.json

# Firefox over WebDriver BiDi, with a throwaway profile. Expects Firefox in its default Windows install path.
node docs/perf/run-firefox.mjs http://127.0.0.1:5192/ "Insane" docs/perf/data/ff-insane.json

# Markdown summary of one or more runs
node docs/perf/analyze.mjs docs/perf/data/cr-insane.json docs/perf/data/ff-insane.json

# Object density of the bundled FREEDOM DiVE↓ charts in src/assets/beatmaps/
node docs/perf/density.mjs
```

- The difficulty argument is a circles! difficulty by default. To pick another set, use `"Set|Difficulty"`, for example `"FREEDOM DiVE|ENDLESS DiMENSiONS"` for a heavy stress run. [`flow.js`](perf/flow.js) maps set names to their mappers, so add a set there before benchmarking it.
- `probe.js` is injected before the app loads and records every animation frame while the HUD is visible. `MAXMS` caps the run length (default 300000 ms).
- Close the in-app browser pane and other GPU-heavy windows first.
- [firefox-baseline.md](perf/firefox-baseline.md) records the 2026-12-18 baseline. Its commands predate the circles! default, so its `"ENDLESS DiMENSiONS"` runs now need the `FREEDOM DiVE|` prefix.

## Regression checklist

Run at desktop 1920×1080, 375×812 portrait and 812×375 landscape. Use keyboard and pointer on desktop and touch emulation on phones.

- [ ] The intro shows the rosu! circle. The first click, tap or key opens the menu, and the menu music fades in.
- [ ] Play and the circle both open the selector. Search, Sort, Group, arrow keys (Left and Right move between parent rows), Random and the project sheet all work.
- [ ] A search with no matches shows the empty state, and no unrelated project can be opened. Clearing the search makes selection work again.
- [ ] Choosing a beatmap set previews its song. The Ranking tab stays selected across sets and shows "No scores yet" when empty.
- [ ] Mods open above the bottom bar. Back, Mods or Escape applies the changes and closes the panel. On phones the footer shows Back, Reset mods and speed.
- [ ] Preparation opens straight away, shows Loading until the chart is ready, and hands the backdrop to the player.
- [ ] Play circles! Insane manually. Check the first hits for frame drops, then check the HUD, Skip, pause and resume. Resume needs a click on the orange target or a hit key while hovering it.
- [ ] Results appear at the end. The score shows up in the ranking, and its replay plays from the selector.
- [ ] On phones, starting a map asks for landscape, and turning the phone upright pauses play.
- [ ] Hiding the page silences everything. Coming back fades the sound back in.
- [ ] Turn off Animations, or turn on reduced motion. Transitions become instant and nothing is left mid-animation.
- [ ] Reload on the same origin. Settings, favourites, rankings and replays persist.

## Known device checks

These still need real hardware. Emulation can't cover them.

- iPhone Safari: silence when leaving the page and resume on tap, the lock-screen play button, physical rotation during preparation, and volume after an audio interruption. Gameplay music uses media element volume, which iOS may ignore.
- iPhone layouts: the portrait top and bottom bars, the profile drop-down, the Sort and Group selects and the Mods footer.
- Firefox: music fade-in, and manual-play accuracy on a real profile.
- Every browser: fast scrolling at full speed in the selector.
- A listening pass on the balance between hitsounds, UI cues and music at default mixer levels.
