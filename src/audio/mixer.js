const master = document.querySelector("#volume");
export const channels = ["Master", "Music", "Effect", "Hitsound"];
export const defaultVolume = 60;
export const inactiveKey = "mix-Inactive";
let inactive = Number(localStorage.getItem(inactiveKey) ?? defaultVolume);
let focused = document.hasFocus();
export function setInactiveVolume(value) {
  inactive = value;
  localStorage.setItem(inactiveKey, value);
  master.dispatchEvent(new Event("input"));
}
for (const type of ["blur", "focus"]) {
  window.addEventListener(type, () => {
    focused = type === "focus";
    master.dispatchEvent(new Event("input"));
  });
}
const levels = channels.map((name) =>
  Number(localStorage.getItem("mix-" + name) ?? defaultVolume),
);
// Cap the quadratic curve at the former 50% setting, preserving channel balance.
const maxGain = 0.5 ** 2;
// Interface effects play through Web Audio gain nodes, so they can sit above
// the music, which is capped by the media element's volume of 1.
const cueGain = (dB) => 2 * 10 ** (dB / 20); // Relative to the original 2× gain.
// Hitsounds get no boost: as in osu!, a hit sample plays at master × its
// slider × the chart's sample volume against music at master × its slider,
// through the same master curve and cap.
const boost = [1, 1, cueGain(9), 1];
export function level(i) {
  const volume = focused ? Number(master.value) : Math.min(master.value, inactive);
  return maxGain * (volume / 100) ** 2 * (levels[i] / 100) * boost[i];
}
const mixer = document.createElement("div");
mixer.id = "mixer";
mixer.innerHTML = channels
  .map(
    (name, i) =>
      '<button data-band="' +
      i +
      '" aria-label="' +
      name +
      ' volume"><span></span><b>' +
      name +
      "</b></button>",
  )
  .join("");
const knobs = [...mixer.children];
let timer,
  total = 0,
  previous = 0,
  band = 0;
const saved = channels.map(() => defaultVolume);
export function setChannel(i, value) {
  value = Math.min(100, Math.max(0, value));
  if (i === 0) master.value = value;
  else {
    levels[i] = value;
    localStorage.setItem("mix-" + channels[i], value);
  }
  master.dispatchEvent(new Event("input"));
}
function set(i, value) {
  setChannel(i, value);
  display(i);
}
// Master lives on the top bar's #volume slider; the others in levels.
export const channelVolume = (i) => (i ? levels[i] : Number(master.value));
function display(index) {
  const host = document.querySelector("#freedom[open]") || document.body;
  if (mixer.parentNode !== host) host.append(mixer);
  levels[0] = Number(master.value);
  knobs.forEach((el, i) => {
    el.classList.toggle("active", index === i);
    el.style.setProperty("--amount", levels[i] + "%");
    el.firstChild.textContent = levels[i];
    el.title =
      channels[i] +
      " " +
      levels[i] +
      "% · Click to " +
      (levels[i] ? "mute" : "restore");
    if (levels[i]) saved[i] = levels[i];
  });
  mixer.classList.add("visible");
  clearTimeout(timer);
  if (!mixer.classList.contains("pinned"))
    timer = setTimeout(() => mixer.classList.remove("visible"), 1000);
}
// A click keeps the dials available while the pointer travels across the screen.
export function pinMixer(open) {
  mixer.classList.toggle("pinned", open);
  if (open) {
    display(0);
    knobs[0].focus({ preventScroll: true });
  } else {
    clearTimeout(timer);
    mixer.classList.remove("visible");
  }
}
knobs.forEach((el, i) => (el.onclick = () => set(i, levels[i] ? 0 : saved[i])));
let tick = () => {};
// One wheel notch nudges a channel by 1% and shows the temporary mixer:
// the one under the pointer ([data-band], a dial or a preparation slider),
// otherwise master. preparation.js calls it too, for wheel input while the
// pointer is locked to the player.
export function wheelVolume(e, target = e.target) {
  if (e.ctrlKey || e.metaKey || !e.deltaY) return false;
  e.preventDefault();
  const i = Number(target?.closest?.("[data-band]")?.dataset.band ?? 0);
  wheelStep(e, i);
  return true;
}
export function installMixer(enabled, onTick) {
  tick = onTick;
  window.addEventListener(
    "wheel",
    (e) => {
      // Scrolling panels keep the wheel, except over a volume slider.
      const banded = e.target.closest("[data-band]");
      if (
        (!enabled() && !(mixer.classList.contains("pinned") && mixer.contains(e.target))) ||
        (!banded &&
          e.target.closest("input,select,aside,footer,#game-panel,.prep-settings"))
      )
        return;
      wheelVolume(e);
    },
    { passive: false },
  );
}
function wheelStep(e, i) {
  if (
    band !== i ||
    e.timeStamp - previous > 250 ||
    Math.sign(total) !== Math.sign(e.deltaY)
  )
    total = 0;
  previous = e.timeStamp;
  band = i;
  total += e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? 100 : 1);
  if (Math.abs(total) < 20) return display(i);
  const step = Math.sign(total);
  total = 0;
  set(i, (i ? levels[i] : Number(master.value)) - step);
  tick(levels[i] / 100);
}
