import hitUrl from "../assets/sounds/osu-hit-sound.mp3";
import { level } from "./mixer.js";
import { registerOutput } from "./output.js";

let context, sample, decodedHit, held = false, unlocked = false;
export const soundContext = () => context;
// Whether the context has ever run (after the visitor's first gesture).
export const soundsUnlocked = () => unlocked;
// While the page is away (lifecycle.js) nothing resumes the context or
// queues cues: sources started on a suspended context would all play at once
// when it resumes.
export function holdSounds(on) {
  held = on;
}
function prepareSounds() {
  if (!window.AudioContext) return;
  if (!context) {
    context = new AudioContext();
    registerOutput(context);
    unlocked = context.state === "running";
    context.addEventListener("statechange", () => {
      if (context.state === "running") unlocked = true;
    });
    // A context made while the page is away (after a reload that kept the
    // visitor's activation) may start running; keep it quiet until return.
    if (held) context.suspend().catch(() => {});
  }
  sample ??= fetch(hitUrl)
    .then((response) => response.arrayBuffer())
    .then((bytes) => context.decodeAudioData(bytes))
    .then((buffer) => (decodedHit = buffer))
    .catch(() => {
      sample = undefined;
      return null;
    });
}

export function unlockSounds() {
  prepareSounds();
  if (held) return context;
  if (context?.state === "suspended" || context?.state === "interrupted")
    context.resume().catch(() => {});
  return context;
}

// Keep input responsive even when another control has just played a sound.
const lastPlayed = new Map();
function ready(key, interval) {
  const now = performance.now();
  if (now - (lastPlayed.get(key) ?? -Infinity) < interval) return false;
  lastPlayed.set(key, now);
  return true;
}

function tap(rate, amount) {
  if (!decodedHit || held) return;
  const source = context.createBufferSource();
  const gain = context.createGain();
  source.buffer = decodedHit;
  source.playbackRate.value = rate;
  gain.gain.value = amount;
  source.connect(gain).connect(context.destination);
  source.start();
}

// A soft pitched tail gives each action its own direction. Schedule both
// notes on the audio clock, independent of frame rate and animation timers.
function tone(hz, amount, start, duration) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.frequency.value = hz;
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(amount, start + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.000001, start + duration);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + duration);
}

// Hitsound rate, relative level, first tone (Hz), optional second tone.
const cues = {
  hover: [1.48, 0.1, 1047],
  toolbar: [1.63, 0.1, 1319],
  tile: [1.23, 0.14, 784],
  card: [1.36, 0.11, 880],
  press: [0.82, 0.12, 330],
  select: [1.1, 0.32, 784],
  expand: [1.05, 0.34, 523, 784],
  difficulty: [1.28, 0.28, 988],
  confirm: [1, 0.48, 659, 1047],
  random: [1.38, 0.32, 784, 1175],
  open: [0.98, 0.35, 440, 659],
  close: [0.88, 0.28, 659, 440],
  back: [0.81, 0.34, 523, 330],
  on: [1.3, 0.27, 880, 1175],
  off: [0.91, 0.25, 659, 494],
  key: [1.6, 0.08, 698],
  volume: [1, 0.12, 659],
};

export function uiCue(name, value = 0) {
  const effects = level(2);
  if (!effects || held) return;
  // Wheel input may arrive before the browser allows audio. Don't queue
  // a burst of ticks to play on the visitor's first click.
  if (
    context?.state === "suspended" &&
    navigator.userActivation?.hasBeenActive === false
  )
    return;
  const hover = ["hover", "toolbar", "tile", "card"].includes(name);
  if (hover && (context?.state !== "running" || !ready("hover", 50))) return;
  if (name === "key" && !ready(name, 15)) return;
  if (name === "volume" && !ready(name, 30)) return;
  if ((name === "expand" || name === "difficulty") && !ready(name, 40)) return;
  if (!unlockSounds()) return;
  const [rate, volume, first, second] = cues[name];
  let pitch = 1;
  if (hover) pitch = 0.98 + Math.random() * 0.04;
  if (name === "key") pitch = 0.96 + Math.random() * 0.08;
  if (name === "volume") pitch += Math.max(0, Math.min(1, value)) * 0.2;
  const amount = effects * volume;
  const time = context.currentTime;
  tap(rate * pitch, amount);
  tone(first * pitch, amount * 0.32, time, second ? 0.115 : 0.064);
  if (second) tone(second, amount * 0.26, time + 0.045, 0.16);
}

export function menuSound(rate = 1, volume = 0.38, tick = false) {
  if (!level(2) || (tick && !ready("tick", 50)) || !unlockSounds()) return;
  tap(rate, level(2) * volume);
}

export function installMenuSounds() {
  prepareSounds();
  // Capture before a drawer or dialog can swallow the event or remove its button.
  const controls = 'button:enabled, a[href], input[type="checkbox"], #shade';
  const cards = "[data-project], .chart-list button, .project-child";
  const handled =
    cards + ", #music-disc, #watch-chart, #random, #mute, [data-band], #pause-overlay button, #resume-target";
  document.addEventListener(
    "pointerdown",
    (event) => {
      if (!event.isTrusted || event.button !== 0) return;
      if (context?.state !== "running") unlockSounds();
      if (event.target.closest("#disc, .tile")) uiCue("press");
    },
    true,
  );
  // Animated menus can move beneath a stationary cursor.
  let hovered;
  document.addEventListener(
    "pointermove",
    (event) => {
      if (
        event.pointerType !== "mouse" ||
        event.buttons ||
        event.target.id === "field"
      )
        return;
      const control = event.target.closest(controls);
      if (control === hovered) return;
      hovered = control;
      if (!control || control.id === "shade" || control.closest("#pause-overlay, #resume-gate")) return;
      if (control.matches(cards)) uiCue("card");
      else if (control.matches("header button")) uiCue("toolbar");
      else if (control.matches(".tile, #disc, #music-disc")) uiCue("tile");
      else uiCue("hover");
    },
    true,
  );
  document.addEventListener(
    "click",
    (event) => {
      const control = event.target.closest(controls);
      if (!event.isTrusted || !control || control.matches(handled)) return;
      if (
        control.matches(
          '#back, #home, #key-back, [data-action="back"], [data-action="exit"], [data-page="exit"]',
        )
      )
        uiCue("back");
      else if (
        control.matches(
          '#dismiss, #shade, #close, .pp-top button, .mod-heading button, #mods[aria-expanded="true"], [data-page][aria-expanded="true"]',
        )
      )
        uiCue("close");
      else if (control.matches('input[type="checkbox"]'))
        uiCue(control.checked ? "on" : "off");
      else if (
        control.matches("[data-mod], #favorite, .pp-control[aria-pressed]")
      )
        uiCue(control.getAttribute("aria-pressed") === "true" ? "off" : "on");
      else if (
        control.matches(
          '#disc[aria-expanded="true"], [data-page="projects"], [data-action="resume"], [data-action="retry"]',
        )
      )
        uiCue("confirm");
      else if (
        control.matches("#disc, [data-page], #configure, .map-selected #mods")
      )
        uiCue("open");
      else uiCue("select");
    },
    true,
  );
  document.addEventListener(
    "input",
    (event) => {
      const input = event.target;
      if (!event.isTrusted || event.isComposing) return;
      if (input.matches('input[type="search"]')) uiCue("key");
      if (input.matches('input[type="range"]')) {
        const min = Number(input.min);
        const range = Number(input.max || 100) - min;
        if (range > 0) uiCue("volume", (input.valueAsNumber - min) / range);
      }
    },
    true,
  );
  document.addEventListener(
    "change",
    (event) => {
      if (event.isTrusted && event.target.matches("select")) uiCue("select");
    },
    true,
  );
  document.addEventListener(
    "cancel",
    (event) => {
      if (event.target.matches("dialog:not(#freedom)")) uiCue("close");
    },
    true,
  );
}
