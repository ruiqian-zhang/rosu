# rosu!

Ruiqian Zhang's portfolio, built as an osu!-style project browser. The song selector lists projects next to playable beatmaps.

**Live:** https://rosu.ruiqian.dev/

## Features

- **Project selector.** Projects and beatmap sets share one list. Rows follow an arc, and a cover backdrop crossfades to match the selection. Search, sort and grouping work as in osu!'s song select.
- **Playable beatmaps.** Four bundled sets with 33 difficulties. Gameplay uses an osu!-style judgement HUD with score, combo, accuracy, health and Skip, and a preparation screen before the countdown.
- **Mods, replays and rankings.** Choose mods from a panel above the bottom bar. Each difficulty keeps a local leaderboard with grades and medals, and saved replays can be watched from the selector.
- **Phones.** There are dedicated portrait and landscape layouts. Maps play in landscape: starting one asks the phone to rotate, and turning it upright pauses play.

## Tech stack

- Vanilla JavaScript (ES modules) and CSS, no framework
- [Vite](https://vite.dev/) for the dev server and build
- Canvas 2D for the playfield, and Web Audio for music, hitsounds and the mixer
- [fflate](https://github.com/101arrowz/fflate) to read `.osz` archives in development
- [Lucide](https://lucide.dev/) icons, and Comfortaa and Fredoka via Fontsource
- A Vercel serverless function for the osu! profile rank
- `node:test` for unit tests

## Quick start

Requires Node.js 22.12 or newer.

```sh
git clone https://github.com/ruiqian-zhang/osu-portfolio.git
cd osu-portfolio
npm ci
npm run dev
```

Open the URL Vite prints (usually http://localhost:5173). No secrets or environment variables are needed.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the Vite dev server, which also serves `/api/osu` and the dev-only `/local-map` route |
| `npm run build` | Build the static site into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm test` | Run the unit tests (`node --test tests/*.test.js`) |
| `npm run format` | Format the code with Prettier |
| `npm run format:check` | Check formatting without writing changes |

## Project structure

```text
.
├── index.html          App shell: intro, menu, selector, dialogs and panels
├── api/                Vercel function for the osu! profile rank (also mounted by Vite in dev)
├── public/             Static files served as-is, including the BTMC skin in public/btmc/
├── src/
│   ├── ui/             Entry point, menu, pages, cursor trail and ambience
│   ├── game/           Gameplay: chart parsing, judgement, grades, playfield, skin, HUD, mods, replays, results
│   ├── selector/       Project selector: list motion, backdrop, details, rankings and project data
│   ├── audio/          Music, mixer, UI sounds, gameplay samples and page lifecycle
│   ├── styles/         Global, mobile, motion and control styles
│   └── assets/         Bundled beatmaps, project images, artwork and sounds
├── tests/              node:test unit tests
├── docs/               Team, development and reference notes, and performance scripts
└── vite.config.js      Vite config with the dev-only API and /local-map middleware
```

## Testing

```sh
npm test
npm run build
```

The unit tests cover grades and medals, hit judgement and spinners, combo colours and slider samples. CI runs `npm ci`, `npm test` and `npm run build` on every push and pull request to `main`. UI changes also need a manual check on desktop and both phone orientations. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Deployment

The site is hosted on Vercel.

- Merging to `main` deploys production at https://rosu.ruiqian.dev/.
- Each pull request gets its own preview deployment.
- [`api/osu.mjs`](api/osu.mjs) runs as a serverless function at `/api/osu`. It returns the public osu!standard global rank shown in the profile panel and caches it for five minutes.

## Credits

- **Skin:** FREEDOM DiVE REiMAGINED BTMC skin by Spoo. The original files are bundled unmodified in `public/btmc/`.
- **Beatmaps:** bundled songs and charts belong to their artists and mappers:

  | Song | Artist | Mapped by |
  | --- | --- | --- |
  | FREEDOM DiVE↓ | xi | FrenZ396 |
  | circles! | nekodex | Affirmation |
  | The Big Black | The Quick Brown Fox | Mismagius |
  | Snow Halation (feat. BeasttrollMC) | Will Stetson | Sotarks, with guest difficulties |

- **Icons:** [Lucide](https://lucide.dev/)
- **Fonts:** [Comfortaa](https://fonts.google.com/specimen/Comfortaa) and [Fredoka](https://fonts.google.com/specimen/Fredoka), via Fontsource
- **Inspiration:** [osu!](https://osu.ppy.sh/) by ppy

rosu! is a fan-made, non-commercial portfolio. It is not affiliated with or endorsed by ppy or osu!.
