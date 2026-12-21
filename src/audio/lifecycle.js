// Leaving the page (another tab or app, a locked phone, the back/forward
// cache) silences the whole site. The menu music pauses where it is instead
// of running on to the next song, pending fades stop, the audio context
// suspends and nothing may start sound until the visitor is back. Then the
// music that was playing resumes from the same place with the menu's slow
// fade-in, or on the next tap where the browser insists on one (iOS can keep
// the context interrupted until then). Gameplay keeps its own pause screen.
//
// gameplay-audio.js imports this module and freedom.js imports that, so this
// runs before freedom.js has finished loading: freedom.js's exports are used
// only from event handlers. Importing it earlier (from sounds.js or main.js's
// first imports) would load freedom.js and its CSS out of order.
import {
  currentBeatmap,
  previewMap,
  previewPaused,
  previewPlaying,
  previewProgress,
  seekPreview,
} from "../game/freedom.js";
import { holdSounds, soundContext, soundsUnlocked, unlockSounds } from "./sounds.js";

const fadeIn = 1400; // The same slow rise as the menu music's first start.
const gestures = ["pointerdown", "pointerup", "touchend", "keydown", "click"];
const listeners = [];
let away = document.hidden;
let resumeMusic = null; // { set, progress } of the song paused on leaving
let cancelWait = null;
holdSounds(away);

export const pageAway = () => away;
// hide runs as the page goes away; show once it is back and sound may play.
export function onPageLifecycle(hide, show) {
  listeners.push({ hide, show });
}

function stopPreview() {
  if (previewPaused()) return;
  previewMap(false, true); // pauses at once and cancels pending fades
}

function leave() {
  if (away) return;
  away = true;
  cancelWait?.();
  if (previewPlaying())
    resumeMusic ??= { set: currentBeatmap(), progress: previewProgress() };
  stopPreview();
  for (const { hide } of listeners) hide?.();
  holdSounds(true);
  const context = soundContext();
  if (context?.state === "running") context.suspend().catch(() => {});
}

function arrive() {
  if (!away || document.hidden) return;
  away = false;
  holdSounds(false);
  // Once unlocked, the context runs for good. iOS may already have
  // interrupted it before the page hid, and may hold resume() until a tap.
  const context = soundContext();
  if (!soundsUnlocked() || context.state === "closed") return restart();
  if (context.state !== "running") context.resume().catch(() => {});
  if (context.state === "running") return restart();
  const done = () => {
    cancelWait = null;
    context.removeEventListener("statechange", onState);
    for (const type of gestures) removeEventListener(type, onGesture, true);
  };
  const onState = () => {
    if (context.state !== "running") return;
    done();
    restart();
  };
  const onGesture = () => {
    if (navigator.userActivation?.isActive === false) return;
    done();
    unlockSounds();
    restart();
  };
  context.addEventListener("statechange", onState);
  for (const type of gestures) addEventListener(type, onGesture, true);
  cancelWait = done;
}

function restart() {
  for (const { show } of listeners) show?.();
  const music = resumeMusic;
  resumeMusic = null;
  // The visitor may already have chosen other music.
  if (!music || currentBeatmap() !== music.set || !previewPaused()) return;
  previewMap(true, false, fadeIn);
  seekPreview(music.progress);
}

document.addEventListener("visibilitychange", () =>
  document.hidden ? leave() : arrive(),
);
addEventListener("pagehide", leave);
document.addEventListener("freeze", leave);
// Back/forward cache restores and unfrozen pages.
addEventListener("pageshow", arrive);
document.addEventListener("resume", arrive);
// Nothing starts while away: a timer or a lock-screen control that plays the
// preview is paused again straight away. previewchange doesn't bubble, so
// listen while it travels down to the player.
document.addEventListener(
  "previewchange",
  () => {
    if (away) stopPreview();
  },
  true,
);
