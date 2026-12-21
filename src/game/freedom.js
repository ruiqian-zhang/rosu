import "./freedom.css";
import { level } from "../audio/mixer.js";
import { playOffset, recordTiming } from "../audio/offset.js";
import { legacyAudio, registerOutput } from "../audio/output.js";
import { unlockSounds } from "../audio/sounds.js";
import { gameAudio } from "../audio/gameplay-audio.js";
import { skinImage, loadSkin } from "./skin.js";
import { cursorWidth, desktopCursor } from "./skin-cursor.js";
import { mousePosition, trailAt } from "../ui/cursor-trail.js";
import { updateSkinLabel } from "./skin-hud.js";
import freedomSong from "../assets/beatmaps/freedom.mp3";
import freedomCover from "../assets/beatmaps/freedom.jpg";
import circlesSong from "../assets/beatmaps/circles/circles.mp3";
import circlesCover from "../assets/beatmaps/circles/circles.jpg";
import bigblackSong from "../assets/beatmaps/bigblack/bigblack.mp3";
import bigblackCover from "../assets/beatmaps/bigblack/bigblack.jpg";
import snowSong from "../assets/beatmaps/snowhalation/snowhalation.mp3";
import snowCover from "../assets/beatmaps/snowhalation/snowhalation.jpg";
export const bundledCharts = import.meta.glob("../assets/beatmaps/**/*.txt", {query:"?raw",import:"default"});
let activeMods;
import { unzipSync, strFromU8 } from "fflate";
import { parseChart } from "./chart.js";
import { createRun } from "./judgement.js";
import { createFieldSprites, drawField, warmField } from "./playfield.js";
import { showResults, exitResults } from "./results.js";
import { createPreparation } from "./preparation.js";
import { saveReplay, loadReplay, pruneReplays, packFrames, unpackFrames, scoreReplay } from "./replays.js";

const game = document.createElement("dialog");
game.id = "freedom";
game.setAttribute("aria-label", "FREEDOM DiVE↓ rhythm player");
game.innerHTML = `<canvas id="field"></canvas>
<div id="game-hud" hidden>
<div id="health" role="meter" aria-label="Health" aria-valuemin="0" aria-valuemax="100" aria-valuenow="100"><span>♥</span><div><i></i></div></div>
<div id="score"></div><div id="accuracy"></div><div id="combo"></div>
<progress id="song-progress" max="1" value="0" aria-label="Song progress"></progress>
<div id="game-message"></div><img id="section-result" hidden alt="">
<button id="touch-pause" aria-label="Pause"><i></i><i></i></button></div>
<div id="game-panel" hidden></div>
<div id="results" hidden></div>
<div id="pause-overlay" hidden>
<h2>paused</h2>
<div class="pause-actions">
<button data-action="resume"><span>Continue</span></button>
<button data-action="retry"><span>Retry</span></button>
<button data-action="exit"><span>Quit</span></button>
</div>
<div id="pause-details"></div>
</div>
<div id="resume-gate" hidden>
<p>Click the orange cursor to resume</p>
<button id="resume-target" aria-label="Resume at the paused cursor"></button>
</div>`;
document.body.append(game);
const $ = (s) => game.querySelector(s);
const panel = $("#game-panel"),
  hud = $("#game-hud"),
  canvas = $("#field"),
  ctx = canvas.getContext("2d");
const volume = document.querySelector("#volume");
volume.addEventListener("input", () => (audio.volume = level(1)));
const overlay = $("#pause-overlay");
const resumeGate = $("#resume-gate"), resumeTarget = $("#resume-target");
const health = $("#health");
const scoreLabel = $("#score"), comboLabel = $("#combo"), accuracyLabel = $("#accuracy");
const message = $("#game-message"), progress = $("#song-progress");
const sectionResult = $("#section-result");
// Adding or removing nodes, or toggling [hidden], anywhere under <body>
// invalidates the page's body-level :has() rules and restyles ~300 elements
// (17-29 ms, two to four dropped frames at 144 Hz). During play, change only
// text node data, src and inline styles, which those rules don't depend on.
sectionResult.hidden = false;
sectionResult.style.display = "none";
message.append("");
const skipShown = () => !skip.hidden && skip.style.display !== "none";
const hideSkip = () => (skip.style.display = "none");
const results = $("#results");
const preparation = createPreparation(game);
const { skip } = preparation;
let transitionTimer, skipTo, leadIn = 0, leadInEnd;
let replay = false,
  frames = [],
  frameIndex = 0,
  rating;
let retries = 0;
// The chart text of the current run, for the results screen's pp.
let chartSource;
const audio = new Audio();
registerOutput(audio);
// Each playable set. A difficulty is [label, score id, objects, AR, circles,
// sliders, OD, HP, color, CS, bundled chart]. Score ids key local rankings, so
// they must stay unique across sets. Star ratings come from rosu-pp-js 4.0.1.
export const beatmaps = [
  {
    key: "FREEDOM DiVE↓",
    title: "FREEDOM DiVE↓",
    artist: "xi",
    creator: "FrenZ396",
    set: 1074758,
    released: "January 2021",
    bpm: 222.22,
    // First beat in ms, from the first uninherited timing point.
    offset: 2133,
    duration: 261,
    song: freedomSong,
    cover: freedomCover,
    // PreviewTime is 164126 ms on all four bundled difficulties.
    preview: 164.126,
    stars: [5.33, 6.5, 7.36, 7.97],
    difficulties: [
      ["Insane", "insane", 968, 9, 424, 542, 8, 4.5, "#ef65bd", 4, "../assets/beatmaps/insane.txt"],
      ["Extra", "extra", 1303, 9.3, 775, 526, 8.8, 5, "#8561da", 4, "../assets/beatmaps/extra.txt"],
      ["Extreme", "extreme", 1579, 9.6, 1084, 493, 9.2, 5.5, "#5956cf", 4, "../assets/beatmaps/extreme.txt"],
      ["ENDLESS DiMENSiONS", "endless", 2009, 9.8, 1553, 454, 9.6, 6, "#383baa", 4, "../assets/beatmaps/endless.txt"],
    ],
    // Development can read the original archive from Downloads instead.
    archive: "031a19ddde64d74230bf064f7469254824de5be6de2b27ae1eb14cd43976566c",
  },
  {
    key: "circles!",
    title: "circles!",
    artist: "nekodex",
    creator: "Affirmation",
    set: 2242407,
    released: "September 2024",
    bpm: 184,
    offset: 2581,
    duration: 140,
    song: circlesSong,
    cover: circlesCover,
    preview: 2.499,
    stars: [2.11, 2.46, 3.38, 4.66],
    difficulties: [
      ["Easy", "circles-easy", 200, 3.4, 84, 113, 1.3, 1.7, "#4fc3f7", 2.9, "../assets/beatmaps/circles/easy.txt"],
      ["Normal", "circles-normal", 303, 5.5, 112, 191, 3.8, 3.4, "#4fe0c0", 3.2, "../assets/beatmaps/circles/normal.txt"],
      ["Hard", "circles-hard", 395, 7.6, 152, 243, 5.6, 4.2, "#b5e655", 3.8, "../assets/beatmaps/circles/hard.txt"],
      ["Insane", "circles-insane", 496, 9, 252, 244, 7.6, 4.8, "#ff8a5c", 4, "../assets/beatmaps/circles/insane.txt"],
    ],
  },
  {
    key: "The Big Black",
    title: "The Big Black",
    artist: "The Quick Brown Fox",
    creator: "Mismagius",
    set: 867737,
    released: "June 2021",
    bpm: 180.15,
    offset: 6979,
    duration: 144,
    song: bigblackSong,
    cover: bigblackCover,
    preview: 4.647,
    stars: [2.05, 2.53, 3.35, 3.62, 4.9, 5.98, 7.02, 7.15, 7.55],
    difficulties: [
      ["Easy", "bigblack-easy", 148, 4, 53, 95, 3, 3, "#53ffc8", 3.5, "../assets/beatmaps/bigblack/easy.txt"],
      ["Normal", "bigblack-normal", 217, 6, 68, 148, 5, 3.5, "#81fe4f", 4, "../assets/beatmaps/bigblack/normal.txt"],
      ["Advanced", "bigblack-advanced", 336, 7, 123, 212, 6, 4, "#f7ea5d", 4, "../assets/beatmaps/bigblack/advanced.txt"],
      ["Hard", "bigblack-hard", 350, 8.5, 115, 234, 7.5, 4.5, "#f9c860", 4, "../assets/beatmaps/bigblack/hard.txt"],
      ["Insane", "bigblack-insane", 638, 9, 367, 270, 8.5, 5, "#ff4e6f", 4, "../assets/beatmaps/bigblack/insane.txt"],
      ["Extra", "bigblack-extra", 747, 9.4, 390, 356, 9, 5, "#b34bc0", 4, "../assets/beatmaps/bigblack/extra.txt"],
      ["Remastered Extreme", "bigblack-remastered-extreme", 768, 10, 377, 389, 9, 5, "#4c4ac4", 4, "../assets/beatmaps/bigblack/remastered-extreme.txt"],
      ["Extreme", "bigblack-extreme", 909, 9.7, 415, 493, 9.2, 4.5, "#4240ba", 4, "../assets/beatmaps/bigblack/extreme.txt"],
      ["Riddle me this, riddle me that...", "bigblack-riddle", 875, 10, 334, 540, 10, 4.5, "#24219a", 4, "../assets/beatmaps/bigblack/riddle.txt"],
    ],
  },
  {
    key: "Snow Halation",
    title: "Snow Halation (feat. BeasttrollMC)",
    artist: "Will Stetson",
    creator: "Sotarks",
    set: 881764,
    released: "December 2018",
    bpm: 173,
    // A 3/4 bar starts at 31 ms; the 4/4 grid used for the rest of the song starts at 738.
    offset: 738,
    duration: 121,
    song: snowSong,
    cover: snowCover,
    // PreviewTime is 50594 ms on all sixteen difficulties.
    preview: 50.594,
    stars: [2.2, 2.46, 3.44, 4.27, 4.37, 4.54, 4.62, 4.74, 4.91, 5.09, 5.12, 5.36, 5.42, 5.53, 5.54, 5.64],
    difficulties: [
      ["Senna's Easy", "snow-senna-easy", 148, 4, 44, 101, 3, 3, "#61ff9f", 3.5, "../assets/beatmaps/snowhalation/senna-easy.txt"],
      ["Yuri-'s Normal", "snow-yuri-normal", 217, 5, 98, 118, 5, 4, "#78ff5a", 3, "../assets/beatmaps/snowhalation/yuri-normal.txt"],
      ["Shunao's Hard", "snow-shunao-hard", 307, 8, 98, 207, 6, 5, "#f7df5e", 3.7, "../assets/beatmaps/snowhalation/shunao-hard.txt"],
      ["Yuri-'s Insane", "snow-yuri-insane", 337, 8, 200, 136, 8, 5, "#ff7b69", 3.7, "../assets/beatmaps/snowhalation/yuri-insane.txt"],
      ["Lasse's Insane", "snow-lasse-insane", 308, 9, 149, 159, 8, 5.8, "#ff746a", 4, "../assets/beatmaps/snowhalation/lasse-insane.txt"],
      ["NiNo's Insane", "snow-nino-insane", 366, 8.5, 210, 154, 8.1, 5, "#ff686b", 4, "../assets/beatmaps/snowhalation/nino-insane.txt"],
      ["Namki's Insane", "snow-namki-insane", 387, 8.8, 226, 158, 8.2, 6, "#ff626c", 4, "../assets/beatmaps/snowhalation/namki-insane.txt"],
      ["Akitoshi's Insane", "snow-akitoshi-insane", 330, 9, 172, 157, 8.3, 6, "#ff596d", 3.8, "../assets/beatmaps/snowhalation/akitoshi-insane.txt"],
      ["Doormat's Insane", "snow-doormat-insane", 390, 9, 252, 136, 8.4, 5, "#fe4e70", 4, "../assets/beatmaps/snowhalation/doormat-insane.txt"],
      ["toybot's Expert", "snow-toybot-expert", 387, 9.1, 219, 168, 8.5, 6, "#f34c7e", 4.5, "../assets/beatmaps/snowhalation/toybot-expert.txt"],
      ["Reform's Extra", "snow-reform-extra", 340, 9, 163, 176, 9, 5, "#f14c81", 3.5, "../assets/beatmaps/snowhalation/reform-extra.txt"],
      ["Nevo's Extra", "snow-nevo-extra", 334, 9.2, 167, 165, 9.3, 5, "#e24994", 4, "../assets/beatmaps/snowhalation/nevo-extra.txt"],
      ["Onlybiscuit's Extra", "snow-onlybiscuit-extra", 380, 9, 236, 144, 9.2, 5, "#de4999", 4, "../assets/beatmaps/snowhalation/onlybiscuit-extra.txt"],
      ["A r M i N's Extra", "snow-armin-extra", 365, 9.2, 208, 155, 9.4, 5.2, "#d748a2", 3.8, "../assets/beatmaps/snowhalation/armin-extra.txt"],
      ["Kalibe's Expert", "snow-kalibe-expert", 427, 9.2, 280, 147, 8.7, 6, "#d648a3", 4.2, "../assets/beatmaps/snowhalation/kalibe-expert.txt"],
      ["Gift", "snow-gift", 407, 9.2, 273, 134, 9.4, 5, "#d047ab", 4, "../assets/beatmaps/snowhalation/gift.txt"],
    ],
  },
];
// circles! is the default music; afterwards the most recent set keeps playing.
let map = beatmaps[1];
export const currentBeatmap = () => map;
const cover = (set) => 'url("' + set.cover + '")';
let choice = 0,
  speed = 1,
  hidden = false,
  auto = false,
  settings,
  chart,
  run,
  state,
  raf,
  serial = 0;
// Only FREEDOM DiVE has the development-only local archive import.
const local = beatmaps[0];
async function loadMap(blob) {
  const id = serial;
  try {
    if (blob.size > 16000000) throw Error();
    const bytes = await blob.arrayBuffer();
    const hash = Array.from(
      new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
      (n) => n.toString(16).padStart(2, "0"),
    ).join("");
    if (hash !== local.archive) throw Error();
    if (id !== serial || local.media) return;
    const files = unzipSync(new Uint8Array(bytes));
    const url = (name, type) =>
      URL.createObjectURL(new Blob([files[name]], { type }));
    local.media = {
      song: url("audio.mp3", "audio/mpeg"),
      charts: local.difficulties.map(([, key]) =>
        strFromU8(
          files[
            Object.keys(files).find((name) =>
              name.toLowerCase().includes("[" + key),
            )
          ],
        ),
      ),
    };
    // Runs that are already loading keep the bundled chart and song.
  } catch {
    console.warn("The local FREEDOM DiVE↓ archive isn't the original set 1074758; using the bundled charts.");
  }
}
const pointer = { x: 256, y: 192 },
  held = new Set(),
  ink = [];
let drawing = false,
  scale,
  ratio,
  sprites,
  ox,
  oy;
// Firefox advances media currentTime in ~40 ms steps, which made notes move in
// jumps and judged taps late. Between updates, extrapolate on the frame clock
// and ease toward each new reading, never letting gameplay time run backwards.
const clock = { live: false, time: 0 };
function resetClock(time = 0) {
  clock.live = clock.moving = false;
  clock.time = time;
}
// The playing event can precede audible playback by over 100 ms. Wait for
// the media clock to advance before extrapolating or dating startup taps.
const startupTaps = [];
let offsetMs = 0;
function songTime() {
  return mediaTime() - offsetMs * speed;
}
function mediaTime() {
  const now = performance.now(),
    media = audio.currentTime * 1000,
    rate = audio.playbackRate;
  if (leadIn) return Math.min(0, (now - leadInEnd) * speed);
  if (audio.seeking) return clock.time;
  if (!clock.live || audio.paused) {
    Object.assign(clock, { live: !audio.paused, moving: false, media, rate, wall: now, seen: now, at: now, step: 0 });
    return (clock.time = Math.max(clock.time, media));
  }
  if (media !== clock.media || rate !== clock.rate) {
    // Edge can crawl through its first few audio samples. Never predict
    // farther ahead than one observed tick, including on coarse clocks.
    clock.step = Math.max(clock.step, media - clock.media);
    // Estimate the tick boundary only for a stepped clock. A fresh reading
    // every frame already describes now, so a midpoint would lead by half a frame.
    const stepped = clock.moving && clock.seen > clock.changed;
    const wall = stepped ? (clock.seen + now) / 2 : now;
    if (!clock.moving) {
      clock.time = Math.max(clock.time, media);
      clock.at = now;
    }
    Object.assign(clock, { moving: true, media, rate, wall, changed: now });
  }
  clock.seen = now;
  // Hold still until playback is seen to advance, and stop extrapolating if
  // the media clock stalls.
  if (!clock.moving) return (clock.at = now), (clock.time = Math.max(clock.time, media));
  const target = media + Math.min(now - clock.wall, 120) * rate;
  let time = clock.time + (now - clock.at) * rate;
  const error = target - time;
  time = Math.abs(error) > 80 ? target : time + error * (1 - Math.exp((clock.at - now) / 120));
  clock.at = now;
  return (clock.time = Math.max(clock.time, Math.min(time, media + clock.step)));
}
function stop() {
  prepCursor.hidden = true;
  gameAudio.stop();
  sectionResult.style.display = "none";
  cursorTrail.length = 0;
  clearTimeout(transitionTimer);
  preparation.hide();
  // Keep the last interpolated frame as a floor across pause and resume.
  resetClock(clock.time);
  startupTaps.length = 0;
  game.classList.remove("failing", "fall-away");
  if (document.pointerLockElement === canvas) document.exitPointerLock();
  overlay.hidden = true;
  resumeGate.hidden = true;
  hud.inert = false;
  results.hidden = true;
  serial++;
  cancelAnimationFrame(raf);
  audio.pause();
  held.clear();
  drawing = false;
  ink.length = 0;
}
// Upright phones wait here until the phone turns sideways: the map's art
// behind, a phone turning onto its side, and what is about to play. The
// selector's Back button stays at the bottom (preparation.js) to cancel.
// Icons: lucide smartphone and rotate-ccw; bot, as on the Autoplay button.
const turnIcon = `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
<g class="turn-phone"><rect x="15" y="6" width="18" height="36" rx="4"/><path d="M24 35.5h.01" stroke-width="3.4"/></g>
<g class="turn-arrow" transform="translate(-2 -5)"><path d="M4.5 18a20 20 0 0 1 13-13.2"/><path d="M4 9.5v8.6h8.6"/></g></svg>`;
const botIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2M20 14h2M15 13v2M9 13v2"/></svg>`;
function showTurn() {
  game.style.setProperty("--map-dim", 0.45);
  game.style.setProperty("--map-blur", "5px");
  hud.hidden = true;
  panel.hidden = false;
  panel.className = "turn";
  game.classList.add("turning");
  const [label] = map.difficulties[choice];
  const chips = [speed !== 1 && speed + "×", hidden && "Hidden"]
    .filter(Boolean)
    .map((mod) => '<span class="turn-chip mod">' + mod + "</span>")
    .join("");
  panel.innerHTML = `<div class="turn-hint" role="status">
<span class="turn-icon" aria-hidden="true">${turnIcon}</span>
<h2>Turn your phone sideways${auto ? " to watch" : ""}</h2>
<p>${auto ? "Autoplay" : "The map"} starts once your phone is in landscape.</p></div>
<div class="turn-map">
<div class="turn-cover" aria-hidden="true"></div>
${auto ? '<span class="turn-auto">' + botIcon + "Autoplay</span>" : ""}
<div class="turn-text"><b>${map.title}</b><span class="turn-artist">${map.artist}</span>
<span class="turn-diff">${label}<em>★ ${(rating ?? map.stars[choice]).toFixed(2)}</em><span class="turn-chip">${Math.round(map.bpm)} BPM</span>${chips}</span>
<small>Mapped by ${map.creator}</small></div></div>`;
  panel.scrollTop = 0;
}
function hidePanel() {
  if (!panel.hidden) panel.hidden = true;
  game.classList.remove("turning");
}
// Load errors use the pause screen's layout: a short message with Retry and
// Back (Quit), never the old start panel.
let retryLoad;
function showError(text, retry) {
  stop();
  state = "error";
  retryLoad = retry;
  hidePanel();
  hud.hidden = true;
  ctx.resetTransform();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  game.style.setProperty("--map-dim", 0.45);
  game.style.setProperty("--map-blur", "5px");
  overlay.classList.add("failed");
  overlay.querySelector("h2").textContent = "error";
  overlay.querySelector("[data-action=resume]").hidden = true;
  $("#pause-details").textContent = text;
  overlay.hidden = false;
  overlay.querySelector("[data-action=retry]").focus({ preventScroll: true });
}
let preload;
function prepareMap() {
  if (
    import.meta.env.DEV &&
    ["localhost", "127.0.0.1"].includes(location.hostname)
  ) {
    preload ??= fetch("/local-map", { headers: { "X-Local-Map": "1" } })
      .then((r) => (r.ok ? r.blob() : null))
      .then((blob) => blob && loadMap(blob))
      .catch(() => null);
  }
  return preload;
}
const preview = new Audio();
registerOutput(preview);
// Phones play in landscape. Starting a map upright asks the phone to turn
// (locking the orientation where the browser allows it) and waits; turning
// upright mid-song pauses, and the pause screen asks to turn back.
export const upright = matchMedia(
  "(orientation:portrait) and (max-width:760px), (orientation:portrait) and (pointer:coarse) and (hover:none)",
);
upright.addEventListener("change", () => {
  if (upright.matches) pause();
});
let lockedLandscape = false;
function forceLandscape() {
  if (!upright.matches) return;
  // Must run inside the tap that starts the map. Android locks once the page
  // is fullscreen; iOS has neither, so the rotate prompt does the asking.
  const lock = () =>
    screen.orientation?.lock?.("landscape").then(() => (lockedLandscape = true)).catch(() => {});
  const root = document.documentElement;
  if (!document.fullscreenElement && root.requestFullscreen)
    root.requestFullscreen({ navigationUI: "hide" }).then(lock, () => {});
  else lock();
}
function releaseLandscape() {
  if (!lockedLandscape) return;
  lockedLandscape = false;
  screen.orientation?.unlock?.();
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
}
// Resolves once the phone is sideways (at once if it already is).
const sideways = () =>
  new Promise((resolve) => {
    if (!upright.matches) return resolve();
    const turned = () => {
      if (upright.matches) return;
      upright.removeEventListener("change", turned);
      resolve();
    };
    upright.addEventListener("change", turned);
  });
export const previewPaused = () => preview.paused;
export const previewPlaying = () => previewActive && !preview.paused;
export const previewProgress = () =>
  preview.duration && preview.dataset.set === map.key ? preview.currentTime / preview.duration : 0;
export function seekPreview(fraction) {
  if (!preview.duration || preview.dataset.set !== map.key) return;
  preview.currentTime = Math.max(0, Math.min(1, fraction)) * preview.duration;
}
export function musicLabel() {
  return preview.paused ? "Play music" : "Pause music";
}
for (const name of ["play", "pause", "loadedmetadata"])
  preview.addEventListener(name, () =>
    game.dispatchEvent(new Event("previewchange")),
  );
export function togglePreview() {
  if (!previewActive) previewMap(true);
  else if (!preview.paused) fadePreview(0, 0);
  else playPreview(0);
}
// The selector's preview of a selected beatmap loops while the visitor
// decides; elsewhere a finished song tells the menu to play the next one.
preview.loop = true;
export function loopPreview(on) {
  preview.loop = on;
}
preview.addEventListener("ended", () =>
  game.dispatchEvent(new Event("previewended")),
);
// Pulse the menu circles on the beat of the playing set, in phase with it.
const beatNames = new Set(["disc-beat", "hover-pulse", "disc-flash"]);
let beatSynced = 0;
function syncBeat() {
  const beat = 60000 / map.bpm;
  document.documentElement.style.setProperty("--beat", beat + "ms");
  beatSynced = performance.now();
  if (preview.paused || preview.dataset.set !== map.key) return;
  const phase = (((preview.currentTime * 1000 - map.offset) % beat) + beat) % beat;
  for (const el of document.querySelectorAll("#disc, #disc > *, #music-disc > *"))
    for (const animation of el.getAnimations())
      if (beatNames.has(animation.animationName)) animation.currentTime = phase;
}
for (const name of ["play", "seeked"]) preview.addEventListener(name, syncBeat);
preview.addEventListener("timeupdate", () => {
  if (performance.now() - beatSynced > 2000) syncBeat();
});
syncBeat();
let previewActive = false;
let previewGain, previewAnalyser, previewBins, fadeTimer, previewRequest = 0, previewLevel = 0;
// The menu's circle spectrum reads the playing preview. It taps the signal
// before the volume gain, so muting doesn't flatten the visualizer.
export function previewSpectrum() {
  if (preview.paused || !previewLevel) return null;
  // The default music can start before the audio context is allowed to run,
  // so wire the analyser as soon as it is.
  if (!previewAnalyser && !connectPreview(previewContext)) return null;
  previewAnalyser.getByteFrequencyData(previewBins);
  return previewBins;
}
// iOS ignores media element volume (it always reads back 1) but honours
// muted, so until the preview is routed through Web Audio a fade there can
// only start silent.
const fixedVolume = (() => {
  const probe = new Audio();
  probe.volume = 0.5;
  return probe.volume === 1;
})();
let fadingIn = false;
function previewVolume() {
  const value = level(1) * previewLevel;
  if (previewGain) {
    previewGain.gain.value = value;
    preview.muted = false;
  } else {
    preview.volume = value;
    if (fixedVolume) preview.muted = fadingIn || !value;
  }
}
volume.addEventListener("input", previewVolume);

// Short fades are linear. Longer fade-ins rise evenly in loudness and settle
// gently: loudness follows a quarter sine, and loudness grows roughly with
// amplitude^0.6, so the gain starts slowly and lands without a step.
const loudnessCurve = (t) => Math.sin((t * Math.PI) / 2) ** (1 / 0.6);
function fadePreview(target, duration) {
  clearInterval(fadeTimer);
  const start = performance.now();
  const from = previewLevel;
  const curve = duration > 400 && target > from ? loudnessCurve : (t) => t;
  fadingIn = curve === loudnessCurve;
  function step() {
    const t = duration && from !== target
      ? Math.min(1, (performance.now() - start) / duration)
      : 1;
    if (t === 1) fadingIn = false;
    previewLevel = from + (target - from) * curve(t);
    previewVolume();
    if (t === 1) {
      clearInterval(fadeTimer);
      if (!target) preview.pause();
    }
  }
  fadeTimer = setInterval(step, 16);
  step();
}

// Mobile browsers may ignore media element volume. Route the preview through
// the same unlocked Web Audio context as the interface once it is running.
// Returns whether the analyser is connected.
let previewContext;
function connectPreview(context) {
  if (legacyAudio) return false;
  if (previewGain) return true;
  if (context && context !== previewContext) {
    previewContext = context;
    // The gesture that starts the music also resumes the context, which
    // only reports running a moment later. Route the preview then, so the
    // volume and the spectrum apply from the start of the fade.
    context.addEventListener("statechange", () => {
      if (!preview.paused && connectPreview(context)) previewVolume();
    });
  }
  if (context?.state !== "running") return false;
  previewGain = context.createGain();
  previewAnalyser = context.createAnalyser();
  previewAnalyser.fftSize = 1024;
  previewAnalyser.smoothingTimeConstant = 0.72;
  previewBins = new Uint8Array(previewAnalyser.frequencyBinCount);
  const source = context.createMediaElementSource(preview);
  source.connect(previewAnalyser);
  source.connect(previewGain).connect(context.destination);
  preview.volume = 1;
  previewVolume();
  return true;
}
async function playPreview(delay, fade = 200) {
  const request = ++previewRequest;
  clearInterval(fadeTimer);
  fadingIn = fade > 400 && preview.paused;
  connectPreview(unlockSounds());
  previewVolume();
  try {
    // Keep play() in the original gesture. Only the audible fade waits for
    // selection to settle, so moving past the map doesn't produce a blip.
    await Promise.all([preview.play(), new Promise(resolve => setTimeout(resolve, delay))]);
    if (request === previewRequest && !preview.paused) fadePreview(1, fade);
  } catch (error) {
    if (request === previewRequest && error.name !== "AbortError") {
      previewActive = false;
      fadingIn = false;
    }
  }
}

// fade: how long the music takes to come in, in ms. The menu music starts on
// the intro's click or key, so it fades in slowly from silence instead of
// starting abruptly; selector previews and the play button come in quickly.
export function previewMap(selected, immediate = false, fade = 200) {
  // Browsers refuse audible playback until the first click, tap or key.
  // Don't ask before then (where the browser can tell us): the music starts
  // with the intro's click, the same on every load and in every browser.
  if (selected && navigator.userActivation?.hasBeenActive === false) return;
  if (selected === previewActive && !immediate) return;
  if (!selected) {
    previewActive = false;
    previewRequest++;
    fadePreview(0, immediate ? 0 : 280);
    return;
  }
  if (game.open) return;
  previewActive = true;
  if (map === local && !local.media && import.meta.env.DEV) prepareMap();
  if (preview.dataset.set !== map.key) {
    preview.pause();
    preview.src = map.song;
    preview.dataset.set = map.key;
  }
  if (preview.paused) preview.currentTime = map.preview;
  playPreview(preview.paused && fade <= 200 ? 150 : 0, fade);
}
// Switch the set used by the preview and the player. A playing preview of
// another set stops so the next previewMap(true) starts the new song.
export function setBeatmap(set) {
  game.style.setProperty("--freedom-cover", cover(set));
  game.setAttribute("aria-label", set.title + " rhythm player");
  if (set === map) return;
  if (previewActive) previewMap(false, true);
  map = set;
  syncBeat();
}
export function openBeatmap(prefs, set, index, mods, stars) {
  opening++; // Drops a ranking entry that is still loading.
  forceLandscape();
  setBeatmap(set);
  rating = stars;
  previewMap(false, true);
  activeMods = touchScreen.matches ? { ...mods, touch: true } : mods;
  speed = mods.speed;
  hidden = mods.hidden;
  auto = mods.watch;
  retries = 0;
  choice = index;
  settings = prefs;
  game.showModal();
  return start(mods.watch, false, true);
}
// Older ranking entries did not record their mods.
const noMods = { nf: false, speed: 1, hidden: false, watch: false, easy: false, hard: false, pitch: false, mirror: false };
// Reopen a ranked run: rebuild its judgement from the saved inputs, which
// reproduces the original score exactly, then show its results. Watch replay
// plays the same inputs back. A score ranked before replays were saved shows
// only what its ranking entry kept.
let opening = 0;
export async function openRecord(prefs, set, index, stars, entry) {
  const request = ++opening;
  const id = set.difficulties[index][1],
    time = entry.time;
  let saved;
  try {
    if (entry.replay) saved = await loadReplay(id, time);
  } catch {}
  saved ??= { mods: entry.mods ?? { ...noMods }, retries: null, entry };
  // Load before the player opens: the selector stays until the results are
  // ready, so there is no loading screen to cancel.
  let data;
  try {
    data = await (set.media ? set.media.charts[index] : bundledCharts[set.difficulties[index][10]]());
  } catch {}
  // A newer request, or a map started meanwhile, wins.
  if (request !== opening || (game.open && state !== "error")) return true;
  setBeatmap(set);
  rating = stars;
  previewMap(false, true);
  activeMods = saved.mods;
  speed = activeMods.speed;
  hidden = activeMods.hidden;
  auto = false;
  retries = saved.retries ?? 0;
  choice = index;
  settings = prefs;
  if (!game.open) game.showModal();
  stop();
  try {
    chart = parseChart(data, activeMods);
    chartSource = data;
    if (saved.frames) {
      frames = unpackFrames(saved.frames);
      run = scoreReplay(chart, frames);
    } else run = { objects: chart.objects, stats: null };
  } catch {
    showError("Could not load this replay.", () => openRecord(prefs, set, index, stars, entry));
    return true;
  }
  replay = true;
  state = "results";
  hidePanel();
  hud.hidden = true;
  ctx.resetTransform();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  game.style.setProperty("--map-dim", 0.12);
  game.style.setProperty("--map-blur", "0px");
  showResults(results, run, map.difficulties[choice], rating, map, activeMods, retries, saved.frames ? { time } : saved.entry, chartSource);
  showResultsScreen();
  return true;
}
const touchScreen = matchMedia("(pointer: coarse) and (hover: none)");
const desktopScale = () => Math.min(innerWidth / 600, innerHeight / 470);
const desktopPointer = matchMedia("(hover: hover) and (pointer: fine)");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const cursorTrail = [];
const cursorImage = skinImage("cursor@2x.png");
cursorImage.addEventListener("load", updateCursor);
let cursorScale;
export function setCursorSize(size) {
  if (cursorScale === size) return;
  cursorScale = size;
  updateCursor();
}
function updateCursor() {
  if (desktopPointer.matches && cursorImage.naturalWidth)
    document.documentElement.style.setProperty("--game-cursor", desktopCursor(desktopScale() * cursorScale));
}
desktopPointer.addEventListener("change", updateCursor);
function resize() {
  cursorTrail.length = 0;
  const w = innerWidth,
    h = innerHeight,
    dpr = Math.min(devicePixelRatio, 2);
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  // Touch screens leave a slimmer margin around the field so it, and its
  // circles, come out bigger.
  scale = touchScreen.matches ? Math.min(w / 540, h / 404) : desktopScale();
  ox = (w - 512 * scale) / 2;
  oy = (h - 384 * scale) / 2;
  ratio = canvas.width / w;
  if (locked && inPreparation()) positionPrepCursor();
  if (state === "resuming") positionResumeTarget();
}
window.addEventListener("resize", () => {
  updateCursor();
  if (game.open) resize();
});
const chartData = () =>
  map.media ? map.media.charts[choice] : bundledCharts[map.difficulties[choice][10]]();

// Preparation opens straight away and the chart, skin and samples load
// behind it. Should it want to start first, it shows a small loading
// indicator and starts once everything is ready.
let loaded = false, startWhenLoaded = null;
function prepareRun() {
  state = "preparing";
  const id = serial;
  let dragging = false;
  function onInteract(held = dragging) {
    if (id !== serial || state !== "preparing") return;
    dragging = held;
    clearTimeout(transitionTimer);
    startWhenLoaded = null;
    preparation.waiting(false);
    if (!held) transitionTimer = setTimeout(leave, 2000);
  }
  function leave() {
    if (!game.open || id !== serial) return;
    if (upright.matches || document.hidden) return onInteract();
    if (!loaded) {
      startWhenLoaded = leave;
      return preparation.waiting(true);
    }
    preparation.waiting(false);
    state = "starting";
    applyBackground();
    preparation.leave();
    transitionTimer = setTimeout(() => {
      preparation.hide();
      transitionTimer = setTimeout(() => {
        if (!game.open || id !== serial) return;
        if (upright.matches || document.hidden) return prepareRun();
        resume();
      }, 600);
    }, 400);
  }
  preparation.show({ map, choice, rating, settings, onInteract });
  onInteract();
}

async function start(watch, playback = false, fromSelector = false) {
  stop();
  replay = playback;
  frameIndex = 0;
  if (!replay) frames = [];
  auto = watch;
  offsetMs = playOffset(settings, map.difficulties[choice][1]);
  state = "loading";
  const id = serial;
  loaded = false;
  startWhenLoaded = null;
  hidePanel();
  hud.hidden = true;
  preparation.mountBar(fromSelector);
  canvas.style.cursor = "";
  pointer.x = 256;
  pointer.y = 192;
  resize();
  // Request capture during the launch gesture, before loading the chart.
  captureMouse();
  const soundReady = gameAudio.init(unlockSounds(), overlay);
  try {
    // Manual and autoplay runs share the selected chart and audio.
    const { media } = map;
    const song = media?.song ?? map.song;
    if (audio.dataset.src !== song) {
      audio.src = song;
      audio.dataset.src = song;
    }
    // Prime the media element in the original gesture before the countdown.
    audio.play().catch(() => {});
    audio.pause();
    // The selector's Back button is available throughout. Upright, ask for
    // landscape straight away; the chart loads meanwhile.
    if (upright.matches) showTurn();
    else prepareRun();
    const [data] = await Promise.all([chartData(), loadSkin(), soundReady]);
    if (!game.open || id !== serial) return;
    sprites = createFieldSprites();
    chart = parseChart(data, activeMods);
    chartSource = data;
    run = createRun(chart, auto, gameAudio.hit);
    // Create every HUD digit before play, so a hit only edits text and src
    // and never inserts nodes (see sectionResult above).
    const digits = String(chart.objects.length).length;
    for (const [label, longest, initial] of [
      [scoreLabel, "0".repeat(9), "00000000"],
      [comboLabel, "0".repeat(digits) + "×", "0×"],
      [accuracyLabel, "100.00%", "100.00%"],
    ]) {
      updateSkinLabel(label, longest);
      updateSkinLabel(label, initial);
    }
    // Preserve a full approach even for songs that start on the first note.
    const intro = chart.objects[0].time + offsetMs * speed - Math.max(chart.approach + 150, 1200 * speed);
    leadIn = Math.max(0, -intro / speed);
    skipTo = intro >= 750 * speed ? intro : 0;
    resetClock();
    audio.currentTime = 0;
    audio.playbackRate = speed;
    audio.preservesPitch = !activeMods.pitch;
    if (state === "loading" && upright.matches) {
      if (panel.hidden) showTurn();
      await sideways();
      if (!game.open || id !== serial) return;
      resize();
    }
    warm();
    loaded = true;
    if (state === "loading") {
      hidePanel();
      prepareRun();
    } else startWhenLoaded?.();
  } catch (error) {
    console.error(error);
    if (id === serial && game.open)
      showError("Could not load the chart or skin.", () => start(auto, replay));
  }
}
// Preparation is the warm-up for the first hit: draw every field sprite
// once on the gameplay canvas, so textures and GPU pipelines exist before play.
function warm() {
  ctx.setTransform(scale * ratio, 0, 0, scale * ratio, ox * ratio, oy * ratio);
  warmField(ctx, sprites, chart.radius);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}
function applyBackground() {
  game.style.setProperty("--map-dim", settings.dim / 100);
  game.style.setProperty("--map-blur", settings.blur * 0.25 + "px");
}
function positionResumeTarget() {
  // Pointer coordinates stay in map space. Only clamp the button, never aim.
  const inside = (value, length, margin) =>
    Math.max(margin, Math.min(length - margin, value));
  const x = inside(ox + pointer.x * scale, innerWidth, resumeTarget.offsetWidth / 2);
  const y = inside(oy + pointer.y * scale, innerHeight, resumeTarget.offsetHeight / 2);
  resumeTarget.style.left = x + "px";
  resumeTarget.style.top = y + "px";
  resumeGate.classList.toggle("near-prompt", y >= innerHeight * 0.38 && y <= innerHeight * 0.56);
  // Resizing clears the canvas. Redraw without advancing judgement or audio.
  paint((leadIn ? -leadIn * speed : clock.time) - offsetMs * speed);
}
function requestResume() {
  if (state !== "paused" || upright.matches) return;
  gameAudio.stop();
  if (auto || replay) return resume();
  state = "resuming";
  overlay.hidden = true;
  hud.inert = true;
  resumeGate.hidden = false;
  positionResumeTarget();
  game.focus({ preventScroll: true });
}
function activateResume() {
  if (state !== "resuming" || upright.matches) return;
  resume();
}
// Wait for a completed click/tap so neither press nor release hits the field.
resumeTarget.onclick = (event) => {
  if (event.detail) activateResume();
};
function resume() {
  applyBackground();
  overlay.hidden = true;
  resumeGate.hidden = true;
  hud.inert = false;
  audio.volume = level(1);
  state = "playing";
  hidePanel();
  hud.hidden = false;
  canvas.style.cursor = auto || replay ? "" : "none";
  prepCursor.hidden = true;
  game.focus({ preventScroll: true });
  captureMouse();
  if (leadIn) leadInEnd = performance.now() + leadIn;
  else playSong();
  render();
}
function playSong() {
  const id = serial;
  audio.play().catch(() => {
    if (id === serial) showError("Audio could not start.", () => start(auto, replay));
  });
}
function skipIntro() {
  if (state !== "playing" || !skipShown()) return;
  hideSkip();
  game.focus({ preventScroll: true });
  if (mediaTime() >= skipTo) return;
  audio.currentTime = skipTo / 1000;
  cursorTrail.length = 0;
  resetClock(skipTo);
  skipTo = 0;
}
skip.onclick = skipIntro;
// Skip sits above the canvas and displays the native cursor while hovered.
let overSkip = false;
skip.onpointerenter = (event) => { overSkip = event.pointerType === "mouse"; };
skip.onpointerleave = () => { overSkip = false; };
function failSequence() {
  state = "failing";
  if (document.pointerLockElement === canvas) document.exitPointerLock();
  canvas.style.cursor = "";
  game.classList.add("failing");
  if (settings.motion && !reducedMotion.matches)
    game.classList.add("fall-away");
  const started = performance.now();
  audio.preservesPitch = false;
  gameAudio.fail();
  function slowDown(now) {
    if (state !== "failing") return;
    const progress = Math.min(1, Math.max(0, (now - started) / 1050));
    audio.playbackRate = Math.max(0.25, speed * (1 - progress));
    audio.volume = level(1) * (1 - progress) ** 2;
    if (progress === 1) summary(false);
    else raf = requestAnimationFrame(slowDown);
  }
  raf = requestAnimationFrame(slowDown);
}
function summary(done) {
  stop();
  const { accuracy, failed } = run.stats;
  state = failed ? "failed" : done ? "results" : "paused";
  if (!done) {
    if (failed) {
      ctx.resetTransform();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    overlay.classList.toggle("failed", failed);
    overlay.querySelector("h2").textContent = failed ? "failed" : "paused";
    overlay.querySelector("[data-action=resume]").hidden = failed;
    canvas.style.cursor = "";
    overlay.hidden = false;
    $("#pause-details").innerHTML =
      "Retry count <b>" +
      retries +
      "</b><br>Song progress <b>" +
      Math.floor(progress.value * 100) +
      "%</b><br>Accuracy <b>" +
      accuracy.toFixed(2) +
      "%</b>";
    overlay.querySelector("button:not([hidden])").focus({ preventScroll: true });
    if (!failed) gameAudio.pause();
    return;
  }
  canvas.style.cursor = "";
  ctx.resetTransform();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  hud.hidden = true;
  game.style.setProperty("--map-dim", 0.12);
  game.style.setProperty("--map-blur", "0px");
  if (!replay) {
    const saved = showResults(
      results,
      run,
      map.difficulties[choice],
      rating,
      map,
      activeMods,
      retries,
      null,
      chartSource,
    );
    // Keep the inputs so the ranking entry can reopen these results and
    // replay. Saving is best effort: the score is recorded either way.
    if (saved.recorded) {
      const id = map.difficulties[choice][1];
      if (!auto && run.stats.finished && !failed)
        recordTiming(id, run.objects, speed, offsetMs);
      saveReplay(id, saved.time, { frames: packFrames(frames), mods: { ...activeMods }, retries })
        .then(() => pruneReplays(id, saved.kept))
        .catch(() => {});
    }
  }
  gameAudio.applause();
  showResultsScreen();
}
function showResultsScreen() {
  results.hidden = false;
  results.scrollTop = 0;
  results.querySelector("[data-action=again]").focus({ preventScroll: true });
}
function updateLabel(node, value) {
  const text = node.firstChild;
  if (text?.nodeType === Node.TEXT_NODE && !text.nextSibling) {
    if (text.data !== value) text.data = value;
  } else if (node.textContent !== value) node.textContent = value;
}
function render() {
  if (state !== "playing") return;
  if (leadIn && performance.now() >= leadInEnd) {
    leadIn = 0;
    playSong();
  }
  const media = mediaTime();
  const time = media - offsetMs * speed;
  if (startupTaps.length && media > 0) flushStartupTaps(time);
  if (skipTo) {
    if (media >= skipTo) {
      hideSkip();
      skipTo = 0;
    } else {
      // Revealed once on the first frame of play, alongside the HUD.
      if (skip.hidden) skip.hidden = false;
      skip.style.setProperty("--remaining", 1 - media / skipTo);
    }
  }
  if (replay && !auto) {
    while (frameIndex < frames.length && frames[frameIndex][0] <= time) {
      const [t, x, y, pressed] = frames[frameIndex++];
      pointer.x = x;
      pointer.y = y;
      if (pressed === null) run.tap(t, pointer);
      else run.update(t, pointer, pressed);
    }
  } else {
    if (!auto) frames.push([time, pointer.x, pointer.y, held.size > 0]);
    run.update(time, pointer, held.size > 0);
  }
  const { score, accuracy, combo, finished } = run.stats;
  // Canvas text can resolve styles. Draw before invalidating the HUD layout.
  if (!finished && !audio.ended) paint(time);
  const hp = Math.ceil(run.stats.health * 10) / 10;
  if (health.ariaValueNow !== String(hp)) {
    health.ariaValueNow = String(hp);
    health.style.setProperty("--hp", hp + "%");
    health.classList.toggle("critical", hp <= 30);
  }
  updateSkinLabel(accuracyLabel, accuracy.toFixed(2) + "%");
  updateSkinLabel(comboLabel, combo + "×");
  updateSkinLabel(scoreLabel, String(score).padStart(8, "0"));
  progress.value = time / chart.objects.at(-1).end;
  if (run.stats.failed) return failSequence();
  if (finished || audio.ended) {
    // Freeze scoring and keep the final HUD and music tail through the outro.
    state = "finishing";
    hideSkip();
    updateLabel(message, "");
    const ended = performance.now();
    function outro() {
      paint(time + (performance.now() - ended) * speed);
      raf = requestAnimationFrame(outro);
    }
    outro();
    transitionTimer = setTimeout(() => summary(true), 2500);
    return;
  }
  const rest = chart.breaks.find(([start, end]) => start <= time && time < end);
  gameAudio.section(rest, hp);
  const showSection = rest && rest[1] - rest[0] >= 2000 && time < rest[0] + 1100;
  const sectionHidden = sectionResult.style.display === "none";
  if (showSection && sectionHidden) {
    sectionResult.src = skinImage(hp >= 50 ? "section-pass@2x.png" : "section-fail@2x.png").src;
    sectionResult.style.display = "";
  } else if (!showSection && !sectionHidden) sectionResult.style.display = "none";
  updateLabel(message,
    showSection ? "" : rest ? "Break · " + Math.ceil((rest[1] - time) / 1000) + "s"
      : auto && time < chart.objects[0].time - chart.approach ? "Autoplay" : "");
  raf = requestAnimationFrame(render);
}
function paint(time) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale * ratio, 0, 0, scale * ratio, ox * ratio, oy * ratio);
  const nativeCursor = state === "resuming" || (overSkip && skipShown() && !locked && !replay);
  const trail = settings.motion && !reducedMotion.matches ? cursorTrail : null;
  if (!trail) cursorTrail.length = 0;
  drawField(ctx, chart, run, time, nativeCursor ? null : pointer, auto, hidden, sprites, cursorScale, trail);
  while (ink.length && time - ink[0].time > 1150) ink.shift();
  ctx.save();
  const smoke = skinImage("cursor-smoke.png");
  for (let i = 1; i < ink.length; i++) {
    const p = ink[i],
      prev = ink[i - 1];
    if (p.begin) continue;
    ctx.globalAlpha = Math.max(0, 1 - (time - p.time) / 1150);
    const steps = Math.ceil(Math.hypot(p.x - prev.x, p.y - prev.y) / 4);
    for (let j = 0; j < steps; j++) {
      const t = j / steps;
      ctx.drawImage(smoke, prev.x + (p.x - prev.x) * t - 6, prev.y + (p.y - prev.y) * t - 6, 12, 12);
    }
  }
  ctx.restore();
}
let locked = false;
const prepCursor = cursorImage.cloneNode();
prepCursor.id = "prep-cursor";
prepCursor.alt = "";
prepCursor.hidden = true;
game.append(prepCursor);
const inPreparation = () => state === "loading" || state === "preparing" || state === "starting";
function captureMouse() {
  if (auto || replay || !desktopPointer.matches || !canvas.requestPointerLock ||
      document.pointerLockElement || !game.open) return;
  // Browsers may deny capture. Native controls and absolute aim still work.
  canvas.requestPointerLock()?.catch(() => {});
}
function positionPrepCursor() {
  const x = Math.max(0, Math.min(innerWidth - 1, ox + pointer.x * scale));
  const y = Math.max(0, Math.min(innerHeight - 1, oy + pointer.y * scale));
  pointer.x = (x - ox) / scale;
  pointer.y = (y - oy) / scale;
  prepCursor.style.width = cursorWidth * scale * cursorScale + "px";
  prepCursor.style.translate = x + "px " + y + "px";
}
document.addEventListener("pointerlockchange", () => {
  const hadLock = locked;
  locked = document.pointerLockElement === canvas;
  if (locked && game.open && inPreparation() && !auto && !replay) {
    pointer.x = (mousePosition.x - ox) / scale;
    pointer.y = (mousePosition.y - oy) / scale;
    positionPrepCursor();
    prepCursor.hidden = false;
  } else if (locked && (state !== "playing" || !game.open || auto || replay)) {
    document.exitPointerLock();
  } else if (hadLock && !locked) {
    prepCursor.hidden = true;
    if (inPreparation() && game.open) game.close();
    else pause();
  }
});
function move(event) {
  const mouse = !event.pointerType || event.pointerType === "mouse";
  if (mouse && locked) {
    if (event.type !== "mousemove") return;
    pointer.x = Math.max(
      -ox / scale,
      Math.min(
        (innerWidth - ox) / scale,
        pointer.x + (event.movementX * settings.sensitivity) / scale,
      ),
    );
    pointer.y = Math.max(
      -oy / scale,
      Math.min(
        (innerHeight - oy) / scale,
        pointer.y + (event.movementY * settings.sensitivity) / scale,
      ),
    );
  } else {
    // When pointer lock is unavailable, retain reach at low sensitivity.
    const axis = (pos, half) => {
      const delta = pos - half;
      const factor = mouse ? settings.sensitivity : 1;
      const edge = Math.max(0, (2 * Math.abs(delta)) / half - 1);
      return (
        Math.max(
          -half,
          Math.min(half, delta * (factor + Math.max(0, 1 - factor) * edge)),
        ) / scale
      );
    };
    pointer.x = 256 + axis(event.clientX, innerWidth / 2);
    pointer.y = 192 + axis(event.clientY, innerHeight / 2);
  }
  if (drawing) ink.push({ ...pointer, time: songTime() });
}
function recordTap(time, point) {
  frames.push([time, point.x, point.y, null]);
  run.tap(time, point);
}
function flushStartupTaps(time) {
  const now = performance.now();
  for (const tap of startupTaps)
    recordTap(time - (now - tap.stamp) * audio.playbackRate, tap);
  startupTaps.length = 0;
}
function press(key, stamp) {
  if (held.has(key) || replay || auto) return;
  held.add(key);
  // Time the press from when it happened, not when its handler ran: a busy
  // phone can deliver a tap a frame or two late, enough to miss a burst.
  const late = stamp ? Math.max(0, Math.min(100, performance.now() - stamp)) : 0;
  const media = mediaTime();
  const time = media - offsetMs * speed;
  // Snow Halation's first hit (31 ms) can fall between Firefox media ticks.
  if (!leadIn && media === 0 && chart.objects[0].time + offsetMs * speed <= chart.windows[2]) {
    startupTaps.push({ ...pointer, stamp: performance.now() - late });
    return;
  }
  if (startupTaps.length) flushStartupTaps(time);
  recordTap(time - late * audio.playbackRate, pointer);
}
canvas.onpointermove = (event) => {
  if (state === "playing" && !replay) move(event);
};
canvas.onmousemove = (event) => {
  if (!locked || replay) return;
  if (state === "playing") move(event);
  else if (inPreparation()) {
    move(event);
    positionPrepCursor();
    const x = ox + pointer.x * scale, y = oy + pointer.y * scale;
    preparation.lockedMove(x, y);
    trailAt(game, x, y, event.timeStamp);
  }
};
canvas.addEventListener("wheel", event => {
  if (locked && inPreparation())
    preparation.lockedWheel(ox + pointer.x * scale, oy + pointer.y * scale, event);
}, { passive: false });
canvas.onmouseup = (event) => {
  if (locked && inPreparation() && event.button === 0)
    preparation.lockedUp(ox + pointer.x * scale, oy + pointer.y * scale);
};
canvas.oncontextmenu = (e) => e.preventDefault();
canvas.onpointerdown = (e) => {
  if (state !== "playing" || replay) return;
  if (!locked) canvas.setPointerCapture(e.pointerId);
  move(e);
  if (e.pointerType !== "mouse") {
    e.preventDefault();
    if (!settings.disableTouch) press("touch" + e.pointerId, e.timeStamp);
  }
};
canvas.onmousedown = (e) => {
  if (locked && inPreparation() && e.button === 0) {
    e.preventDefault();
    return preparation.lockedDown(ox + pointer.x * scale, oy + pointer.y * scale);
  }
  // Pointer lock directs every click to the canvas, even over the button.
  if (locked && skipShown() && e.button === 0) {
    const { left, right, top, bottom } = skip.getBoundingClientRect();
    const x = ox + pointer.x * scale, y = oy + pointer.y * scale;
    if (x >= left && x <= right && y >= top && y <= bottom) return skipIntro();
  }
  if (
    state === "playing" &&
    !settings.disableMouse &&
    !replay &&
    (e.button === 0 || e.button === 2)
  ) {
    e.preventDefault();
    move(e);
    press("mouse" + e.button, e.timeStamp);
  }
};
window.addEventListener("mouseup", (e) => held.delete("mouse" + e.button));
canvas.onpointerup = canvas.onpointercancel = (e) =>
  held.delete("touch" + e.pointerId);
game.addEventListener("keydown", (e) => {
  // Repeated Escape can force-close a native dialog without a cancelable
  // cancel event. Keep switching between paused views inside the player.
  if (e.key === "Escape" && (state === "paused" || state === "resuming" || state === "playing")) {
    e.preventDefault();
    if (!e.repeat) state === "paused" ? requestResume() : pause();
    return;
  }
  if (e.ctrlKey || e.altKey || e.metaKey)
    return;
  if (state === "resuming" && (e.code === settings.kb1 || e.code === settings.kb2)) {
    e.preventDefault();
    // Use the same hit area as a click, independent of the frozen aim point.
    if (!e.repeat && resumeTarget.matches(":hover")) activateResume();
    return;
  }
  if (state !== "playing") return;
  if (e.code === "Space" && skipShown()) {
    e.preventDefault();
    if (!e.repeat) skipIntro();
    return;
  }
  if (replay) return;
  if (e.code === settings.draw) {
    e.preventDefault();
    if (!drawing)
      ink.push({ ...pointer, begin: true, time: songTime() });
    drawing = true;
  } else if ([settings.kb1, settings.kb2].includes(e.code)) {
    e.preventDefault();
    if (!e.repeat) press(e.code, e.timeStamp);
  }
});
window.addEventListener("keyup", (e) => {
  held.delete(e.code);
  if (e.code === settings?.draw) drawing = false;
});
function pause() {
  if (state === "resuming") return summary(false);
  if (state === "playing" || state === "failing") {
    if (leadIn) leadIn = Math.max(0, leadInEnd - performance.now());
    summary(false);
  }
}
window.addEventListener("blur", pause);
$("#touch-pause").onclick = pause;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
game.oncancel = (e) => {
  e.preventDefault();
  if (state === "finishing") summary(true);
  else if (state === "loading" || state === "preparing" || state === "starting") game.close();
  else if (state === "playing" || state === "failing" || state === "resuming") pause();
  else if (state === "paused") requestResume();
  else if (state === "failed") game.close();
  else if (
    state === "results" &&
    results.querySelector('[aria-pressed="true"]')
  )
    results.querySelector('[aria-pressed="true"]').click();
  else if (state === "results") exitResults(results, () => game.close());
  else game.close();
};
game.onclose = () => {
  releaseLandscape();
  state = "closed";
  frames = [];
  stop();
  game.dispatchEvent(new CustomEvent("chartchange", { detail: choice }));
};
overlay.onclick =
  results.onclick =
    (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (state === "results" && b.dataset.action) {
        const action = b.dataset.action;
        if (["again", "replay", "exit"].includes(action))
          return exitResults(results, () => {
            if (action === "exit") return game.close();
            if (action === "again") retries = 0;
            start(auto, action === "replay");
          });
      }
      switch (b.dataset.action) {
        case "resume":
          return requestResume();
        case "retry":
          if (state === "error") return retryLoad();
          retries++;
          return start(auto, replay);
        case "exit":
          return game.close();
      }
    };
