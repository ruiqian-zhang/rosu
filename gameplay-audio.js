import { level } from "./mixer.js";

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
  if (!buffer || !volume) return;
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
  document.addEventListener("visibilitychange", () => {
    if (!stream?.loop) return;
    if (document.hidden) stream.pause();
    else stream.play().catch(() => {});
  });
  return ready;
}

function hit({ flags = 0, bank = 1, volume = 1, bonus } = {}) {
  const gain = level(3) * 0.56 * volume;
  if (bonus) return play("spinnerbonus.wav", gain);
  play("normal-hitnormal.mp3", gain);
  // BTMC ships identical whistle, standard finish and non-normal clap files.
  // Layer a shared recording only once when multiple flags request it.
  if (flags & 2 || (flags & 4 && bank !== 2) || (flags & 8 && bank !== 1))
    play("normal-hitfinish.mp3", gain);
  if (flags & 4 && bank === 2) play("soft-hitfinish.mp3", gain);
  if (flags & 8 && bank === 1) play("normal-hitclap.wav", gain);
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
  if (!document.hidden) stream.play().catch(() => {});
}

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
