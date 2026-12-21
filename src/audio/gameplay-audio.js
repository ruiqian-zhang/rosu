import { level } from "./mixer.js";
import { onPageLifecycle, pageAway } from "./lifecycle.js";

const assets = "/btmc/";
const actions = { resume: "continue", retry: "retry", exit: "back" };
const samples = [
  "normal-hitnormal.mp3", "normal-hitclap.wav", "normal-hitfinish.mp3",
  "soft-hitfinish.mp3", "spinnerbonus.wav", "sectionpass.mp3", "sectionfail.mp3",
  ...Object.values(actions).flatMap(name => [
    `pause-${name}-hover.ogg`, `pause-${name}-click.ogg`,
  ]),
];
const buffers = new Map();
let context, previousBreak, sectionSound, stream, streamGain, ready;

function play(file, volume) {
  const buffer = buffers.get(file);
  // A suspended context would play queued sources together on its return.
  if (!buffer || !volume || pageAway()) return;
  const source = context.createBufferSource();
  const gain = context.createGain();
  source.buffer = buffer;
  gain.gain.value = volume;
  source.connect(gain).connect(context.destination);
  source.start();
  return source;
}

function init(audioContext, overlay) {
  previousBreak = undefined;
  if (!audioContext || context) return ready;
  context = audioContext;
  // Decode during preparation, never on the first press.
  ready = Promise.allSettled(samples.map(async file => {
    const response = await fetch(assets + file);
    if (!response.ok) throw new Error(file);
    buffers.set(file, await context.decodeAudioData(await response.arrayBuffer()));
  }));
  function pauseAction(event, type) {
    const button = event.target.closest("[data-action]");
    const name = actions[button?.dataset.action];
    if (!name || button.contains(event.relatedTarget)) return;
    play(`pause-${name}-${type}.ogg`, level(2) * 0.7);
  }
  overlay.addEventListener("pointerover", event => {
    if (event.pointerType === "mouse") pauseAction(event, "hover");
  });
  overlay.addEventListener("click", event => pauseAction(event, "click"), true);
  document.querySelector("#volume").addEventListener("input", () => {
    if (streamGain) streamGain.gain.value = level(1);
  });
  return ready;
}

// The skin's twelve <bank>-<sample> files. BTMC's others are byte-identical
// copies of these four recordings, so each name maps to the copy we ship.
const skinFile = {
  "normal-hitnormal": "normal-hitnormal.mp3",
  "soft-hitnormal": "normal-hitnormal.mp3",
  "drum-hitnormal": "normal-hitnormal.mp3",
  "normal-hitwhistle": "normal-hitfinish.mp3",
  "soft-hitwhistle": "normal-hitfinish.mp3",
  "drum-hitwhistle": "normal-hitfinish.mp3",
  "normal-hitfinish": "normal-hitfinish.mp3",
  "soft-hitfinish": "soft-hitfinish.mp3",
  "drum-hitfinish": "normal-hitfinish.mp3",
  "normal-hitclap": "normal-hitclap.wav",
  "soft-hitclap": "normal-hitfinish.mp3",
  "drum-hitclap": "normal-hitfinish.mp3",
};
const bankNames = [, "normal", "soft", "drum"];

// As osu!lazer plays a hit (ConvertHitObjectParser.convertSoundType): the
// hitnormal always (layered under additions, as the skin doesn't turn that
// off), then each requested addition as its own sample from the addition
// bank, all at the object's sample volume. Additions that share a recording
// stack, as they do in osu!. The hitnormal's own bank isn't resolved by
// chart.js; every bank's hitnormal is the same recording.
function hit({ flags = 0, bank = 1, normalBank = bank, volume = 1, bonus } = {}) {
  // The original samples: only the mixer level and the chart's sample
  // volume scale them.
  const gain = level(3) * volume;
  if (bonus) return play("spinnerbonus.wav", gain);
  const sample = (set, name) =>
    play(skinFile[(bankNames[set] ?? "normal") + "-" + name], gain);
  sample(normalBank, "hitnormal");
  if (flags & 4) sample(bank, "hitfinish");
  if (flags & 2) sample(bank, "hitwhistle");
  if (flags & 8) sample(bank, "hitclap");
}

// Stream the long pause and applause tracks instead of keeping minutes of
// decoded stereo PCM resident. A gain node also works on fixed-volume iOS.
function music(file, loop) {
  if (!context) return;
  if (!stream) {
    stream = new Audio();
    streamGain = context.createGain();
    context.createMediaElementSource(stream).connect(streamGain).connect(context.destination);
  }
  streamGain.gain.value = level(1);
  stream.loop = loop;
  stream.src = assets + file;
  if (!pageAway()) stream.play().catch(() => {});
}
// The pause screen's music stops while the page is away and comes back with
// the visitor (gameplay itself stays paused). Applause doesn't restart.
onPageLifecycle(
  () => stream?.pause(),
  () => stream?.loop && stream.play().catch(() => {}),
);

function section(rest, health) {
  if (rest === previousBreak) return;
  previousBreak = rest;
  if (!rest || rest[1] - rest[0] < 2000) return;
  sectionSound = play(health >= 50 ? "sectionpass.mp3" : "sectionfail.mp3", level(2) * 0.32);
}

function stop() {
  if (stream) {
    stream.loop = false;
    stream.pause();
  }
  sectionSound?.stop();
  sectionSound = undefined;
}

export const gameAudio = {
  init, hit, section, stop,
  pause: () => music("pause-loop.mp3", true),
  applause: () => music("applause.ogg", false),
  fail: () => play("sectionfail.mp3", level(2) * 0.32),
};
