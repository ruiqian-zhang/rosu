# Firefox gameplay baseline — 2026-12-18

Measured on commit `901a54a` with the production bundle (`npm run build`, then `npx vite preview --port 5192`). Each run is one full Autoplay pass of FREEDOM DiVE, about 257 s.

## Verdict

**The Canvas 2D renderer is not the bottleneck.** Firefox delivered 144 fps with no dropped frames, including the densest section. The renderer used about 1 ms of each 6.9 ms frame.

**The real Firefox problem is the audio clock.** `HTMLAudioElement.currentTime` in Firefox advances in steps of about 40.4 ms, which is roughly every sixth frame at 144 Hz. Gameplay reads that value directly in `render()` and `press()` in `freedom.js`. As a result:

- **Visual stutter.** Every object's position is computed from a clock that holds still for about 6 frames and then jumps 40 ms. Motion looks like about 25 Hz even though frames arrive on time. A WebGL renderer would not change this.
- **Input timing error.** Taps are timestamped with the same stale clock. They are judged late by 21 ms at the median and by up to 48 ms. The 300 hit window on these charts is about ±22–27 ms, so manual play in Firefox loses accuracy no matter how well the player hits.

Chrome's clock advances smoothly on every frame (0.3 ms jitter).

## Environment

| | |
| --- | --- |
| Machine | 16 threads, on AC power, Windows Balanced plan |
| GPUs | AMD Radeon 780M (primary, driver 32.0.32031.5009) and NVIDIA GeForce RTX 4070 Laptop GPU |
| Display | 1920×1080, DPR 1, 144 Hz |
| Firefox | 162.0.1. Hardware WebRender with the WebRender Layer Compositor, GPU process, D3D11 (not WARP). Accelerated Canvas 2D was enabled. Throwaway profile. |
| Chromium | Chrome 159.0.8154.112. ANGLE D3D11 on the Radeon 780M. |
| Viewport | Firefox 1920×947, Chrome 1920×889 (maximized windows, different browser chrome heights) |
| Audio | Muted at browser level (Firefox `media.volume_scale=0`, Chrome `--mute-audio`) |

## Results

| Metric | Firefox · ENDLESS | Chrome · ENDLESS | Firefox · Insane | Chrome · Insane |
| --- | ---: | ---: | ---: | ---: |
| Average fps | 144.00 | 143.91 | 144.00 | 143.93 |
| Frame interval p50 / p99 / p99.9 (ms) | 6.94 / 6.96 / 6.96 | 6.90 / 7.10 / 7.20 | 6.94 / 6.96 / 6.96 | 6.90 / 7.10 / 7.20 |
| Worst frame (ms) | 13.9 | 145.8 | 7.0 | 138.8 |
| Missed vsyncs (whole run) | 2 | 24 | 0 | 20 |
| `render()` JS mean / p99 (ms) | 0.95 / 1.64 | 1.21 / 2.30 | 0.84 / 1.64 | 1.03 / 2.00 |
| Menu loop behind the game, mean (ms) | 0.27 | 0.14 | 0.27 | 0.14 |
| Frames with a stale audio clock | **82.8%** | 0% | **82.8%** | 0% |
| Audio clock step (median ms) | **40.4** | 6.9 | **40.4** | 6.9 |
| Audio clock jitter, sd (ms) | **11.7** | 0.3 | **11.7** | 0.3 |
| Per-frame clock error, p99 (ms) | **34.2** | 0.9 | **34.2** | 0.9 |
| Audio drift against frame clock | 0.00% | 0.00% | 0.00% | 0.00% |

In the dense section (170–200 s, about 112–125 objects per 10 s on ENDLESS), Firefox missed 1 vsync and Chrome missed none. `render()` time rose only a little, from about 0.95 to 0.99 ms. Chrome's missed vsyncs all fell in the first 10 s of the run (start-up work) plus 4 around 160 s.

The full per-10-second table is in `data/report-2026-12-18.md`.

## Limits of this baseline

- **JS time is not GPU time.** The probe times the `requestAnimationFrame` callbacks. Rasterization and compositing time is inferred from frame pacing, and frame pacing showed no missed frames.
- **This is a fast machine at DPR 1.** A 4K or DPR-2 display, a weaker integrated GPU, or battery saver could still expose renderer cost. Repeat the runs on such a setup before ruling WebGL out entirely.
- **Firefox ran in a throwaway profile** with default graphics settings and full timer precision. Your everyday profile could differ, for example if hardware acceleration was turned off.
- **Autoplay sends no input.** Manual play adds pointer-event and ink-trail work. The input timing error above comes from the clock measurement, not from a recorded manual session.
- **Audio was muted at the browser level.** The clock-step behavior matched the unmuted smoke tests, and drift was zero.

## After the clock fix (commit `d8b9d4f`, was `e027ffd` before the history rewrite)

Same scripts, same machine, with full runs on the build at `d8b9d4f`. Raw data is in `data/fix-*.json`.

| Metric | Firefox · ENDLESS | Firefox · Insane | Chrome · Insane |
| --- | ---: | ---: | ---: |
| Frames with stalled game time | 0% (was 82.8%) | 0% (was 82.8%) | 0% |
| Game-clock error, sd / p99 (ms) | 0.81 / 2.05 | 0.87 / 2.29 | 1.42 / 2.05 |
| Per-frame step error, p99 (ms) | 1.84 (was 34.2) | 2.25 (was 34.1) | 2.18 |
| Game time ever ran backwards | never | never | never |
| Game time vs audio-clock trend (ms) | +5.0 | +5.0 | +1.0 |
| Average fps | 144.00 | 144.00 | 143.89 |

**Chrome · ENDLESS has no clean run yet.** Both attempts overlapped other GPU or CPU work on the shared integrated GPU:
- **First attempt** (`fix-cr-endless.json`): Chrome's own audio clock stalled for 0.6 s at 47 s and 0.24 s at 55 s. The game clock correctly extrapolated for at most 120 ms, then held, and never went backwards.
- **Second attempt** (`fix-cr-endless-rerun.json`): the user's Chrome and the Claude desktop app were together using about 68% of the 3D engine. The run missed 21% of vsyncs, so discard it.

`render()` time was higher in every after-fix run (Firefox about 1.0 ms, Chrome 1.6 ms, against 0.9 and 1.2 ms before). The added clock code is a few arithmetic operations per call, so treat this as machine load until a clean rerun says otherwise.

## Latest working copy on circles! — 2026-12-18

Build of `14bb646` (was `e4493ee`) plus the uncommitted volume-panel and top-bar changes. It includes the rosu! rename, the intro screen and the music-driven menu ring. Autoplay ran on circles! Insane (496 objects, 137 s, peak 51 objects per 10 s), twice in each browser, alternating order. The GPU was idle before the batch, with no process above 2% of the 3D engine. Raw data is in `data/circles-*.json`, and the full tables are in `data/report-circles-2026-12-18.md`.

| Metric | Firefox run 1 / 2 | Chrome run 1 / 2 |
| --- | ---: | ---: |
| Average fps | 144.00 / 144.00 | 143.87 / 143.87 |
| Missed vsyncs | 0 / 0 after the first 10 s (8 / 7 at start-up) | 0 / 0 after the first 10 s (24 / 25 at start-up) |
| `render()` mean / p99 (ms) | 0.91 / 1.84, 0.89 / 1.82 | 1.13 / 2.50, 1.17 / 2.60 |
| Menu loop behind the game, mean (ms) | 0.25 / 0.25 | 0.12 / 0.13 |
| Raw audio clock, stale frames | 82.8% / 82.8% | 0.18% / 0.14% |
| Game clock, stale frames | 0% / 0% | 0% / 0% |
| Game-clock error, sd / p99 (ms) | 0.77 / 2.01, 0.77 / 2.01 | 1.08 / 1.43, 1.13 / 1.53 |
| Game time ran backwards | never | never |

- **Runs are repeatable** to within about 0.05 ms between the two runs in each browser.
- **The new menu ring costs nothing extra during gameplay.** The loop behind the game costs the same as with the old visualizer: 0.25 ms in Firefox (was 0.27) and 0.12 ms in Chrome (was 0.14).
- **The clock fix also helps Chrome.** Its raw audio clock had small hiccups in these runs (3.2 ms sd), and the game clock smoothed them to about 1.1 ms.
- **This chart is light.** circles! peaks at about 40% of ENDLESS DiMENSiONS' density, so these runs show the clock and menu changes are fine but put little load on the renderer. Use `"FREEDOM DiVE|ENDLESS DiMENSiONS"` as the run argument for a stress run.

Scripts now default to circles!. Pass `"Insane"`, `"Hard"` and so on for circles!, or `"FREEDOM DiVE|<difficulty>"` for the other set. The dense window defaults to 40–60 s for circles!; set `DENSE=a-b` (seconds) to override it.

## Recommended next step (instead of starting WebGL)

1. **Smooth the game clock.** Keep an anchor `(audioMs, performance.now())` and refresh it whenever `audio.currentTime` changes. Between changes, extrapolate with `playbackRate`. Clamp so the clock never goes backwards, and resync after seeks, pause/resume, rate changes during failure, and retry. Use this clock in `render()`, `press()`, ink and replay recording. For input, map `event.timeStamp` onto the same clock rather than reading it in the handler.
2. **Measure again with the same scripts.** Target: no stale frames and sub-millisecond per-frame error in Firefox, with score and replay parity in Chrome.
3. **Optional cheap win:** pause the menu snow/spectrum loop (`frame()` in `main.js`) while the gameplay dialog is open. It costs about 0.14–0.27 ms per frame for canvases nobody can see.
4. **Reconsider WebGL** only if a high-DPR or weak-GPU run shows renderer-bound missed frames.

## How to rerun

The scripts are in this folder. Start the preview server first:

```powershell
npm run build
npx vite preview --host 127.0.0.1 --port 5192 --strictPort
```

Then run each browser:

```powershell
node docs/perf/run-firefox.mjs http://127.0.0.1:5192/ "ENDLESS DiMENSiONS" docs/perf/data/ff-endless.json
node docs/perf/run-chrome.mjs http://127.0.0.1:5192/ "ENDLESS DiMENSiONS" docs/perf/data/cr-endless.json
node docs/perf/analyze.mjs docs/perf/data/ff-endless.json docs/perf/data/cr-endless.json
```

- `MAXMS=15000` shortens a run.
- `run-chrome.mjs` takes an optional fourth argument, the channel (`chrome` or `msedge`).
- The Firefox runner uses the installed Firefox over WebDriver BiDi with a temporary profile and `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1`, which it uses to read the graphics report.
- Keep the benchmark window visible and uncovered during runs.

| File | What it does |
| --- | --- |
| `probe.js` | Injected before the app loads. Wraps `requestAnimationFrame` and records the frame timestamp, per-callback JS time and `audio.currentTime` while the gameplay HUD is visible. |
| `flow.js` | Clicks through to Autoplay on the chosen difficulty. |
| `analyze.mjs` | Produces the markdown tables. |
| `density.mjs` | Counts objects per 10 s for each chart. |
