# rosu! website team

The coordinator works as project manager for Ruiqian (the owner). Each new requirement goes to the agent that owns that area; a new agent is added only for an area nobody owns. The coordinator writes the brief, keeps agents out of each other's files, checks every result in the browser before reporting it, and merges pull requests once CI and the preview pass.

## Agents

| Agent | Owns | Files it may edit |
| --- | --- | --- |
| UI | Navigation, Mods, phones, list motion and images, preparation, native pointer trail, HUD and Skip, mixer and pause styling | `src/ui/main.js`, `src/styles/style.css`, `src/styles/mobile.css`, `src/styles/controls.css`, `src/game/mods.js/css`, `src/game/preparation.js/css`, `src/ui/cursor-trail.js`, `src/selector/selector-motion.js`, `src/game/skin-hud.js/css` |
| Gameplay | Clock, judgement, grades, replays, results, skin loading, field rendering and cursor, pause and keyboard resume | `src/game/freedom.js/css`, `src/game/playfield.js`, `src/game/skin.js`, `src/game/skin-cursor.js`, `src/game/chart.js`, `src/game/judgement.js`, `src/game/grades.js`, `src/game/replays.js`, `src/game/results.js/css`, `tests/` |
| Selector | Details, tabs, ranking memory and empty state, project fields, project sheet and cover fades | `src/selector/selector.js/css`, `src/selector/selector-background.js`, `src/selector/ranking.js/css`, `src/selector/project-data.js`, `src/selector/project-panel.js/css` |
| Animation | Entrance and load animations across the site | `src/styles/motion.css` only (proposes any JS hook instead of adding it) |
| Audio | Music startup and fades, Web Audio routing, BTMC samples, UI cues, mixer channels, speaker controls and page lifecycle | `src/game/freedom.js` (audio paths), `src/audio/gameplay-audio.js`, `src/audio/music.js`, `src/audio/mixer.js`, `src/audio/sounds.js`, `src/audio/lifecycle.js` |
| Beatmap import | New beatmap sets: stripped charts, audio, covers, star ratings | New folders under `src/assets/beatmaps/`; returns the `beatmaps` entry for the coordinator to add to `src/game/freedom.js` |
| Repo | Tooling, CI, docs structure | `package.json`, `package-lock.json`, `.github/`, root configs (`vite.config.js`, `.gitignore`, Prettier and editor config), `README.md`, `CONTRIBUTING.md`, `docs/` |

Coordinate shared files, especially `src/game/freedom.js` and `src/ui/main.js`. Sequence edits or have one agent return a diff for the coordinator to apply.

## How a task runs

1. Start with the owner's latest message and any screenshot. Owner messages often arrive while agents are working; a small correction to work in progress goes straight to the agent doing it.
2. Brief the owning agent with the request, the relevant code locations, its file boundary, what to verify (desktop 1920×1080, 375×812 upright, 812×375 landscape) and what to report.
3. Each change goes on its own branch (`feat/`, `fix/`, `perf/`, `chore/` or `docs/`) and opens a pull request against `main`. See [CONTRIBUTING.md](../CONTRIBUTING.md).
4. Keep routine coordination between agents. Verify UI changes in the browser using computed styles and state checks when the pane is hidden. The coordinator merges after CI passes and the Vercel preview checks out; merging deploys production.
5. Give Ruiqian a concise wrap-up after the agents finish, including any outstanding checks. Provide status updates when requested.
6. Commit, push or merge only when the owner asks. No Claude co-author lines.

## Shipped release `5194152`

- [Production](https://rosu.ruiqian.dev/) served `assets/index-TtKcGji0.js` at release. Preserve the 88 byte-verified original files and case-sensitive paths in `public/btmc/`. Keep the existing menu layouts. The standalone `output/skin-preview.html` reads Spoo's FREEDOM DiVE REiMAGINED BTMC skin from the local osu! installation and stays outside the app.
- `npm run build` and all eight tests in `node --test tests/*.test.js` passed. Simulated autoplay cleared all 33 charts. Edge checks covered gameplay, hit samples and pause music on circles! Insane, the solid desktop header, mixer, cursor size and trails, preparation backdrop reuse, pause hover, resize and resume.
- For manual play, Continue or Escape freezes the field. Click or tap the orange target, or hover over it and press either configured hit key. Test both keys after rebinding, confirm off-target presses stay paused and verify the resume input scores no hit. Escape returns to pause. Autoplay and replay bypass the target.
- Phone emulation covered slider drags in both orientations and landscape tap-to-resume. Physical rotation, audio interruption recovery and audible gain on iOS Safari remain unverified. Gameplay music uses media element volume, which iOS may ignore.

## Session of 2026-12-20 (after `0776d8f`)

- **UI:**
  - Phones: opaque landscape tiles; on portrait, a solid desktop-style top bar (menu included) and a new bottom bar.
  - Portrait Settings: round pills on a continuous header strip.
  - Phone profile: drops down from the top bar, sized to its content.
  - Portrait Sort/Group selects: 48 px tall.
  - Left/Right arrows move between parent rows, wrapping at both ends.
  - All `body`/`:root` `:has()` rules replaced by classes: `body.playing`, `body.hint-band`, `body.toured`. Never reintroduce body-level `:has()`. One DOM insertion under body restyled about 290 elements, 20 ms per hit.
- **Selector:**
  - Portrait ranking rows are two-line cards with combo, accuracy and mods.
  - Projects hide the tab row: the lone Details tab is gone, the sheet stays.
- **Audio:**
  - `lifecycle.js` pauses everything and suspends Web Audio when the page is hidden, then resumes with a fade.
  - Hitsounds follow osu!lazer: unity gain, same master curve as music, every addition layered.
- **Gameplay:**
  - First-hit frame drops fixed: HUD text edits in place, sprites warmed during preparation.
  - The old picker and the blue `#game-panel` loading/start screen are removed. Loading and errors live in preparation and the pause overlay.
  - The lazer accuracy / OD / spinner revamp is in progress. Its working notes are kept locally, outside the repo.

## Working notes

| Notes | Use |
| --- | --- |
| [Reference notes](references.md) | Historical. Observations from artwork, screenshots and live osu! interactions, kept apart from requested changes. |
| [Design review](design-review.md) | Historical. Interaction, readability, accessibility and mobile-layout checks against the references. |
| [Development notes](development.md) | Setup, scripts, where things live, perf scripts and the regression checklist. |
| [Selector reference](selector-reference.md) | Historical. Live osu! song-select measurements that the selector was built from. |
| [Performance](perf/) | Gameplay frame-pacing and clock measurements and scripts (circles! by default). |

## Open review items

- Regression check from the first review: enter a search that matches nothing, confirm no unrelated project can be opened, then clear it and check that selection works again.
- Device checks still due: music fade-in on Firefox, Safari and phones; the Mods panel's phone footer; fast scrolling at full speed; Firefox manual-play accuracy; a listening pass for cue balance.
