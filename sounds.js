import hitUrl from "./osu-hit-sound.mp3";
import { level } from "./mixer.js";

let context, sample;
function prepareSounds() {
  if (!window.AudioContext) return;
  context ??= new AudioContext();
  sample ??= fetch(hitUrl)
    .then((response) => response.arrayBuffer())
    .then((bytes) => context.decodeAudioData(bytes))
    .catch(() => {
      sample = undefined;
      return null;
    });
}

export function unlockSounds() {
  prepareSounds();
  if (context?.state === "suspended") context.resume().catch(() => {});
  return context;
}

export function hitSample() {
  return sample;
}

let lastTick = -Infinity;
export function menuSound(rate = 1, volume = 0.38, tick = false) {
  const now = performance.now();
  if (
    !level(2) ||
    (tick && (now - lastTick < 75 || context?.state !== "running"))
  )
    return;
  lastTick = now;
  if (!unlockSounds()) return;
  sample.then((buffer) => {
    if (!buffer || !level(2) || (tick && performance.now() - now > 150)) return;
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    gain.gain.value = level(2) * volume;
    source.connect(gain).connect(context.destination);
    source.start();
  });
}

export function installMenuSounds() {
  prepareSounds();
  // Capture before a drawer or dialog can swallow the event or remove its button.
  const controls = 'button:enabled, a[href], input[type="checkbox"], #shade';
  document.addEventListener("pointerdown", unlockSounds, {
    capture: true,
    once: true,
  });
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
      if (!control || control.id === "shade") return;
      menuSound(1.45, 0.13, true);
    },
    true,
  );
  document.addEventListener(
    "click",
    (event) => {
      const control = event.target.closest(controls);
      if (!control || !event.isTrusted || control.id === "mute") return;
      if (
        control.matches(
          '#back, #dismiss, #shade, #close, [data-action="exit"], [data-page="exit"]',
        )
      )
        menuSound(0.81);
      else if (control.matches("#disc, #music-disc, #open-project, .tile"))
        menuSound(1, 0.55);
      else if (control.matches('input[type="checkbox"]'))
        menuSound(control.checked ? 1.3 : 0.91);
      else menuSound(1.1);
    },
    true,
  );
  document.addEventListener(
    "input",
    (event) => {
      if (event.isTrusted && event.target.matches('input[type="range"]'))
        menuSound(
          1.15 +
            (event.target.valueAsNumber / (Number(event.target.max) || 100)) *
              0.35,
          0.15,
          true,
        );
    },
    true,
  );
  document.addEventListener(
    "change",
    (event) => {
      if (event.target.matches("select")) menuSound(1.2);
    },
    true,
  );
}
