import { createCarousel } from "../selector/selector-motion.js";
import { setSelectorBackground } from "../selector/selector-background.js";
import countryFlag from "../assets/china.svg";
import { phoneLayout } from "../audio/music.js";
import {
  channels, channelVolume, defaultVolume, inactiveKey, installMixer,
  setChannel, setInactiveVolume,
} from "../audio/mixer.js";
import { legacyKey, outputKey, setupOutput } from "../audio/output.js";
import { offsetKey, readTiming, suggestedOffset } from "../audio/offset.js";
import { clearReplays } from "../game/replays.js";
import { installMenuSounds, menuSound, uiCue } from "../audio/sounds.js";
import { adjustedStats } from "../game/chart.js";
import "../styles/controls.css";
import {
  openBeatmap,
  openRecord,
  previewMap,
  beatmaps,
  setBeatmap,
  setCursorSize,
  previewPaused,
  currentBeatmap,
  previewProgress,
  seekPreview,
  upright,
  musicLabel,
  togglePreview,
  previewSpectrum,
  loopPreview,
} from "../game/freedom.js";
import "../styles/motion.css";
import { initAmbience } from "./ambience.js";
import { initMenu } from "./menu.js";
import { initCursorTrail } from "./cursor-trail.js";
import {
  Mail,
  Copy,
  Lightbulb,
  Keyboard,
  RotateCcw,
  createIcons,
  Settings,
  House,
  Music,
  Volume2,
  VolumeX,
  SkipBack,
  SkipForward,
  Play,
  Pause,
  Menu,
  Maximize,
  Minimize,
  CirclePlay,
  Folders,
  CircleX,
  Bot,
  Activity,
  LockKeyhole,
  Cpu,
  X,
  Bell,
  ChevronLeft,
  ArrowRightLeft,
  Shuffle,
  Heart,
  CircleDot,
  CircleEqual,
  CircleDashed,
  ChartNoAxesColumn,
  ListFilter,
  ChevronUp,
  Smartphone,
} from "lucide";
import { pages } from "./pages";
import { projectData } from "../selector/project-data.js";
import { projectImages } from "../selector/project-images.js";
import { openProjectPanel } from "../selector/project-panel.js";
import { renderDetails, missingReplayStats, recoverReplayStats } from "../selector/selector.js";
import { gradeFor, medalFor } from "../game/grades.js";
const $ = (s) => document.querySelector(s);
const icons = {
  Mail,
  Copy,
  Lightbulb,
  Keyboard,
  RotateCcw,
  Settings,
  House,
  Music,
  Volume2,
  VolumeX,
  SkipBack,
  SkipForward,
  Play,
  Pause,
  Menu,
  Maximize,
  Minimize,
  CirclePlay,
  Folders,
  CircleX,
  Bot,
  Activity,
  LockKeyhole,
  Cpu,
  X,
  Bell,
  ChevronLeft,
  ArrowRightLeft,
  Shuffle,
  Heart,
  CircleDot,
  CircleEqual,
  CircleDashed,
  ChartNoAxesColumn,
  ListFilter,
  ChevronUp,
  Smartphone,
};
const drawIcons = () => createIcons({ icons });
const icon = (selector, name, title) => {
  const el = $(selector);
  el.innerHTML = '<i data-lucide="' + name + '"></i>';
  el.setAttribute("aria-label", title);
  drawIcons();
};
const modal = $("dialog");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const defaults = {
  kb1: "KeyZ",
  kb2: "KeyX",
  draw: "KeyC",
  disableMouse: false,
  sensitivity: 1,
  cursorSize: 1,
  disableTouch: false,
  hour24: false,
  dim: 70,
  blur: 0,
  tips: true,
  snow: true,
  motion: !reducedMotion.matches,
  audioOffset: 0,
  autoOffset: false,
};
const saved = JSON.parse(localStorage.getItem("prefs") || "{}");
if (saved.dim == null && Number.isFinite(saved.light))
  saved.dim = 100 - saved.light;
delete saved.light;
// Migrate the previous default once, so 28% can still be chosen later.
if (saved.dimDefault == null && saved.dim === 28) delete saved.dim;
saved.dimDefault = defaults.dim;
const settings = { ...defaults, ...saved };
function apply() {
  setCursorSize(settings.cursorSize);
  document.body.classList.toggle("motion-off", !settings.motion);
  $("#menu-tip").hidden = !settings.tips;
  localStorage.setItem("prefs", JSON.stringify(settings));
}
$("#full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
if (!document.fullscreenEnabled) $("#full").hidden = true;
document.onfullscreenchange = () =>
  icon(
    "#full",
    document.fullscreenElement ? "minimize" : "maximize",
    document.fullscreenElement ? "Exit fullscreen" : "Fullscreen",
  );

const aside = $("aside");
let rankTimer;
async function refreshRanks(card) {
  try {
    const response = await fetch("/api/osu");
    if (!response.ok) return;
    const { global } = await response.json();
    if (!card.isConnected) return;
    const value = card.querySelector(".profile-rank b");
    if (Number.isInteger(global))
      value.textContent = "#" + global.toLocaleString("en-US");
    else if (global === null) value.textContent = "—";
  } catch {
    // Keep the existing snapshot if offline or hosted without the endpoint.
  }
}
const notices = JSON.parse(sessionStorage.getItem("notices") || "[]");
function notify(message) {
  notices.unshift(message);
  notices.splice(12);
  sessionStorage.setItem("notices", JSON.stringify(notices));
}
let panelSlide;
let backdropFade;
function closePanel() {
  cancelBinding();
  if (!panelSlide || reducedMotion.matches || !settings.motion)
    return hidePanel();
  if (panelSlide.playbackRate < 0) return;
  panelSlide.onfinish = hidePanel;
  panelSlide.reverse();
  backdropFade.reverse();
}
function hidePanel() {
  cancelBinding();
  if (panelSlide) {
    panelSlide.onfinish = null;
    panelSlide.cancel();
    backdropFade.cancel();
    backdropFade = null;
    panelSlide = null;
  }
  clearInterval(rankTimer);
  aside.hidden = $("#shade").hidden = true;
  if (aside.dataset.key === "support") $("#panel").replaceChildren();
  $('[data-page][aria-expanded="true"]')?.setAttribute("aria-expanded", "false");
  for (const el of document.querySelectorAll("main,#library,footer"))
    el.inert =
      screen === "intro"
        ? el.tagName === "FOOTER"
        : screen === "projects"
          ? el.id !== "library"
          : el.id === "library";
}
$("#shade").onclick = $("#dismiss").onclick = closePanel;
const groups = [
  ["General", "settings", [["hour24", "24-hour clock"]]],
  ["Input", "keyboard", [], "Shortcuts and gameplay bindings"],
  [
    "User Interface",
    "copy",
    [
      ["tips", "Menu tips"],
      ["snow", "Snowfall"],
      ["motion", "Animation"],
    ],
    "Main Menu",
  ],
  [
    "Gameplay",
    "circle-dot",
    [
      ["dim", "Background dim"],
      ["blur", "Background blur"],
    ],
    "Background",
  ],
  ["Audio", "volume-2", [], "Devices"],
  ["Debug", "cpu", [], "Local data"],
];
const bindingLabels = {
  kb1: "Left button",
  kb2: "Right button",
  draw: "Smoke",
};
const keyName = (code) => code.replace(/^(Key|Digit)([A-Z0-9])$/, "$2");
const capturedCodes = new Set();
let bindingButton;
function cancelBinding() {
  if (!bindingButton) return;
  bindingButton.setAttribute("aria-pressed", "false");
  bindingButton.querySelector("kbd").textContent = keyName(
    settings[bindingButton.dataset.setting],
  );
  bindingButton = null;
  $("#binding-status").textContent = "";
}
function saveBinding(key, code) {
  settings[key] = code;
  const button = aside.querySelector(`[data-setting="${key}"]`);
  button.querySelector("kbd").textContent = keyName(code);
  button.parentNode.querySelector(".reset-setting").hidden =
    code === defaults[key];
}
function conflict(key, code) {
  return Object.keys(bindingLabels).find(
    (k) => k !== key && settings[k] === code,
  );
}
window.addEventListener(
  "keydown",
  (event) => {
    if (event.repeat && capturedCodes.has(event.code)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    if (!bindingButton) return;
    const { code } = event;
    event.stopImmediatePropagation();
    if (code === "Tab") return cancelBinding();
    capturedCodes.add(code);
    event.preventDefault();
    if (event.repeat) return;
    if (code === "Escape") return cancelBinding();
    const key = bindingButton.dataset.setting;
    const status = $("#binding-status");
    if (
      !code ||
      code === "Unidentified" ||
      event.metaKey ||
      event.ctrlKey ||
      event.altKey
    ) {
      status.textContent = "Press one key without Ctrl, Alt, or Meta.";
      return;
    }
    const other = conflict(key, code);
    if (other) {
      status.textContent = `${keyName(code)} is assigned to ${bindingLabels[other]}. Choose another key.`;
      return;
    }
    saveBinding(key, code);
    cancelBinding();
    apply();
  },
  true,
);
window.addEventListener(
  "keyup",
  (event) => {
    if (!capturedCodes.delete(event.code)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  },
  true,
);
window.addEventListener("blur", () => {
  capturedCodes.clear();
  cancelBinding();
});
aside.addEventListener("focusout", (e) => {
  if (e.target === bindingButton) cancelBinding();
});
const sliderText = (key, value) =>
  value + (key === "audioOffset" ? " ms" : key === "sensitivity" || key === "cursorSize" ? "×" : "%");
const audioDefaults = {
  ...Object.fromEntries(channels.map((name) => [name, defaultVolume])),
  inactive: defaultVolume,
  legacyAudio: false,
};
function preferenceValue(key) {
  if (key === "inactive") return Number(localStorage.getItem(inactiveKey) ?? defaultVolume);
  if (key === "legacyAudio") return localStorage.getItem(legacyKey) === "true";
  const channel = channels.indexOf(key);
  return channel < 0 ? settings[key] : channelVolume(channel);
}
function preferenceRow([key, label]) {
  const value = preferenceValue(key);
  const initial = audioDefaults[key] ?? defaults[key];
  if (bindingLabels[key]) {
    const mouse =
      key === "draw"
        ? ""
        : `<kbd class="mouse-key" title="Mouse ${key === "kb1" ? 1 : 2}">M${key === "kb1" ? 1 : 2}</kbd>`;
    const reset = `Reset ${label} to ${keyName(defaults[key])}`;
    return `<div class="row preference-row key-row">
      <button type="button" data-setting="${key}" aria-pressed="false" aria-describedby="binding-status">
        <span>${label}</span><kbd></kbd>${mouse}
      </button>
      <button class="reset-setting" type="button" aria-label="${reset}" title="${reset}" ${value === defaults[key] ? "hidden" : ""}><i data-lucide="rotate-ccw"></i></button>
    </div>`;
  }
  const toggle = typeof value === "boolean";
  const range = {
    audioOffset: 'min="-200" max="200"',
    sensitivity: 'min="0.1" max="6" step="0.1"',
    cursorSize: 'min="0.1" max="2" step="0.1"',
  }[key] ?? 'min="0" max="100"';
  const control = toggle
    ? `<label>${label}<input data-setting="${key}" type="checkbox" ${value ? "checked" : ""}></label>`
    : `<label><span>${label}<span class="slider-value" aria-hidden="true">${sliderText(key, value)}</span></span>
       <input data-setting="${key}" type="range" ${range} value="${value}" aria-valuetext="${sliderText(key, value)}"></label>`;
  const resetLabel = `Reset ${label.toLowerCase()} to ${toggle ? (initial ? "on" : "off") : sliderText(key, initial)}`;
  return `<div class="row preference-row ${toggle ? "toggle-row" : "slider-row"}">
    ${control}
    <button class="reset-setting" type="button" aria-label="${resetLabel}" title="${resetLabel}" ${value === initial ? "hidden" : ""}><i data-lucide="rotate-ccw"></i></button>
  </div>`;
}
function audioPreferences() {
  const suggestion = suggestedOffset(readTiming());
  return `<div class="row device-row"><label>Output device
    <select id="output-device" disabled><option value="">Default</option></select></label>
    <span id="output-status" role="status"></span></div>
    ${preferenceRow(["legacyAudio", "Use legacy audio mode"])}
    <p class="setting-note" id="legacy-note">Play menu music directly without the spectrum visualizer. Takes effect on reload.</p>
    <h4>Volume</h4>
    ${preferenceRow(["Master", "Master"])}
    ${preferenceRow(["inactive", "Master (window inactive)"])}
    ${channels.slice(1).map((name) => preferenceRow([name, name])).join("")}
    <h4>Offset Adjustment</h4>
    ${preferenceRow(["audioOffset", "Audio offset"])}
    <p class="setting-note">Positive values delay notes. Negative values bring them forward.</p>
    <div class="offset-suggestion">
      <p>${suggestion == null ? "Finish three beatmaps with at least 20 timed hits each to get a suggested offset." : "Suggested offset: " + suggestion + " ms"}</p>
      <button class="quick" id="apply-offset" ${suggestion == null ? "disabled" : ""}>Apply suggested offset</button>
    </div>
    ${preferenceRow(["autoOffset", "Adjust beatmap offset automatically"])}
    <p class="setting-note">Use each difficulty’s own timing after three qualifying plays. Until then, use the audio offset above.</p>`;
}
async function clearLocalData(event) {
  const button = event.currentTarget;
  if (!confirm("Clear all rosu! save data in this browser? This permanently deletes scores, replays, favourites, notifications and settings. The page will reload.")) return;
  button.disabled = true;
  try {
    await clearReplays();
    const keys = ["prefs", "projectFavorites", "musicShuffle", "musicVolume",
      inactiveKey, legacyKey, outputKey, offsetKey, ...channels.map((name) => "mix-" + name)];
    for (const key of Object.keys(localStorage)) {
      if (keys.includes(key) || key.startsWith("rui.results.")) localStorage.removeItem(key);
    }
    sessionStorage.removeItem("notices");
    location.reload();
  } catch {
    button.disabled = false;
    alert("Could not clear all saved data. Check browser storage permissions and try again.");
  }
}
const groupId = (name) => name.replaceAll(" ", "-");
function preferences() {
  return `<div class="categories">${groups.map(([group, icon]) => `<button data-group="${groupId(group)}"><i data-lucide="${icon}"></i>${group}</button>`).join("")}</div>
 <div class="preferences"><h2>settings</h2><input id="findPref" aria-label="Search settings" type="search" placeholder="Type to search">
 ${groups
   .map(
     ([
       group,
       ,
       items,
       subsection,
     ]) => `<div id="${groupId(group)}"><h3>${group}</h3>
 ${subsection ? `<h4>${subsection}</h4>` : ""}
 ${group === "Audio" ? audioPreferences() : ""}
 ${group === "Debug" ? `<button class="quick" id="clear-saves">Clear all local save data</button>
   <div class="settings-version"><b>rosu!</b>2026.1221.1</div>` : ""}
 ${items.map(preferenceRow).join("")}
 ${
   group === "Input"
     ? `<button class="quick" id="configure">Configure…</button>
 <h5>Device · Touch</h5>${preferenceRow(["disableTouch", "Disable taps during gameplay"])}
 <h5>Device · Mouse</h5>${preferenceRow(["cursorSize", "Cursor size"])}${preferenceRow(["sensitivity", "Cursor sensitivity"])}${preferenceRow(["disableMouse", "Disable mouse buttons during gameplay"])}`
     : ""
 }</div>`,
   )
   .join("")}</div>
 <div id="keys" hidden>
 <div class="categories">
 <button data-section="global"><i data-lucide="house"></i>Global</button>
 <button data-section="gameplay"><i data-lucide="circle-dot"></i>Gameplay</button>
 <button id="key-back"><i data-lucide="chevron-left"></i>Back</button></div>
 <div class="preferences">
 <h2>key configuration</h2><p>Customise your keys!</p>
 <input type="search" id="key-filter" placeholder="Type to search" aria-label="Search bindings">
 <div id="global"><h3>Global</h3><h4>Menu shortcuts</h4>
 ${[
   ["Previous selection", "Up"],
   ["Next selection", "Down"],
   ["Open selected project", "Enter"],
   ["Back / Pause", "Esc"],
 ]
   .map(
     ([name, key]) =>
       `<div class="row fixed-key">${name}<kbd>${key}</kbd></div>`,
   )
   .join("")}</div>
 <div id="gameplay"><h3>Gameplay</h3><h4>rosu!</h4>
 ${Object.entries(bindingLabels).map(preferenceRow).join("")}
 <button class="quick" id="reset-keys">Reset all bindings in section</button>
 <div id="binding-status" role="status"></div>
 </div><p id="no-keys" hidden>No matching bindings</p></div></div>`;
}

function setupKeys() {
  addTrianglePattern($("#configure"), "#ceb2ff");
  const keys = $("#keys"),
    filter = $("#key-filter");
  const base = keys.previousElementSibling,
    nav = base.previousElementSibling;
  function view(section) {
    filter.value = "";
    filter.oninput();
    for (const button of keys.querySelectorAll("[data-section]"))
      button.setAttribute("aria-pressed", button.dataset.section === section);
    $("#global").hidden = section !== "global";
    $("#gameplay").hidden = section !== "gameplay";
    keys.querySelector(".preferences").scrollTop = 0;
  }
  filter.oninput = () => {
    const query = filter.value.trim().toLowerCase();
    for (const id of ["global", "gameplay"]) {
      const section = $("#" + id);
      for (const row of section.querySelectorAll(".row"))
        row.hidden = !(
          id +
          " " +
          row.textContent +
          " " +
          (row.querySelector("[data-setting]")?.dataset.setting || "")
        )
          .toLowerCase()
          .includes(query);
      section.hidden = !section.querySelector(".row:not([hidden])");
    }
    $("#no-keys").hidden = !!keys.querySelector(".row:not([hidden])");
  };
  $("#configure").onclick = () => {
    keys.hidden = false;
    nav.inert = base.inert = true;
    keys.classList.toggle("no-mouse", settings.disableMouse);
    view("gameplay");
    filter.focus({ preventScroll: true });
  };
  $("#key-back").onclick = () => {
    cancelBinding();
    keys.hidden = true;
    nav.inert = base.inert = false;
    $("#configure").focus({ preventScroll: true });
  };
  for (const button of keys.querySelectorAll("[data-section]"))
    button.onclick = () => view(button.dataset.section);
  $("#reset-keys").onclick = () => {
    cancelBinding();
    for (const key of Object.keys(bindingLabels))
      saveBinding(key, defaults[key]);
    apply();
    $("#binding-status").textContent = "Restored Z, X and C.";
  };
}

function panel(key) {
  if (!aside.hidden && aside.dataset.key === key) {
    if (panelSlide?.playbackRate < 0) {
      panelSlide.onfinish = null;
      panelSlide.reverse();
      backdropFade.reverse();
      return;
    }
    return closePanel();
  }
  hidePanel();
  aside.dataset.key = key;
  aside.hidden = $("#shade").hidden = false;
  if (settings.motion && !reducedMotion.matches) {
    // Side drawers slide in from their docked edge.
    const start =
      key === "settings"
        ? "-100% 0"
        : key === "alerts" || key === "support"
          ? "100% 0"
          : "0 calc(-100% - 12px)";
    const timing = { duration: 240, easing: "ease-out", fill: "both" };
    panelSlide = aside.animate(
      { translate: [start, "0 0"], opacity: [0, 1] },
      timing,
    );
    backdropFade = $("#shade").animate({ opacity: [0, 1] }, timing);
  }
  $(`[data-page="${key}"]`).setAttribute("aria-expanded", "true");
  for (const el of document.querySelectorAll("main,#library,footer"))
    el.inert = true;
  const content = $("#panel");
  if (key === "support") {
    content.innerHTML = `<h2>${pages.support[0]}</h2>${pages.support[1]}`;
    content.scrollTop = 0;
  }
  if (key === "settings") {
    content.innerHTML = preferences();
    let section;
    for (const element of $("#Audio").children) {
      if (element.matches("h4")) section = element.textContent;
      else if (section) (element.querySelector(".quick") ?? element).dataset.search = section;
    }
    $("#clear-saves").onclick = clearLocalData;
    setupOutput($("#output-device"), $("#output-status"));
    $("#apply-offset").onclick = () => {
      const suggestion = suggestedOffset(readTiming());
      if (suggestion == null) return;
      const offset = $('#Audio [data-setting="audioOffset"]');
      offset.value = suggestion;
      offset.dispatchEvent(new Event("input", { bubbles: true }));
    };
    setupKeys();
    for (const button of content.querySelectorAll(".key-row [data-setting]")) {
      button.querySelector("kbd").textContent = keyName(
        settings[button.dataset.setting],
      );
      button.onclick = () => {
        if (button === bindingButton) return cancelBinding();
        cancelBinding();
        button.focus({ preventScroll: true });
        bindingButton = button;
        button.setAttribute("aria-pressed", "true");
        button.querySelector("kbd").textContent = "Press a key";
        $("#binding-status").textContent = "Press Escape to cancel.";
      };
    }
    $("#findPref").oninput = (e) => {
      const query = e.target.value.trim().toLowerCase();
      for (const [name, , , subsection = ""] of groups) {
        const group = $("#" + groupId(name));
        const rows = [...group.querySelectorAll(".row,.quick")];
        for (const row of rows)
          row.hidden = ![
            name,
            name === "Audio" ? null : subsection,
            row.dataset.search,
            row.textContent,
            row.id === "configure"
              ? "keybinds smoke draw left right keyboard"
              : "",
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase()
            .includes(query);
        group.hidden = rows.every((row) => row.hidden);
        if (name === "Audio") {
          const suggestion = group.querySelector(".offset-suggestion");
          suggestion.hidden = $("#apply-offset").hidden;
          for (const note of group.querySelectorAll(".setting-note"))
            note.hidden = note.previousElementSibling.hidden;
          for (const title of group.querySelectorAll("h4")) {
            let next = title.nextElementSibling;
            while (next && next.tagName !== "H4" && next.hidden) next = next.nextElementSibling;
            title.hidden = !next || next.tagName === "H4";
          }
        }
      }
    };
    content.querySelectorAll("[data-group]").forEach(
      (b) =>
        (b.onclick = () => {
          $("#findPref").value = "";
          $("#findPref").dispatchEvent(new Event("input"));
          $("#" + b.dataset.group).scrollIntoView({
            block: "start",
            behavior: settings.motion && !reducedMotion.matches ? "smooth" : "instant",
          });
        }),
    );
  }
  if (key === "about") {
    content.innerHTML = `<h2>Profile</h2>
      <a class="profile-card" href="https://osu.ppy.sh/users/14953174" target="_blank" rel="noopener noreferrer" aria-label="View Mckray’s osu! profile in a new tab">
        <span class="banner">
        <span class="avatar"></span>
        <span>
          <img class="country-flag" src="${countryFlag}" alt="China">
          ${pages.about[0]}
        </span>
          <span class="profile-rank">Global Ranking<b>#139,592</b></span>
        </span>
      </a>${pages.about[1]}`;
    const card = content.querySelector(".profile-card");
    refreshRanks(card);
    rankTimer = setInterval(() => document.hidden || refreshRanks(card), 300000);
  }
  if (key === "alerts") {
    const render = () => {
      content.innerHTML = `<h2>Notifications <em>${notices.length}</em></h2>
 <button id="clear">Clear all</button>${notices.map((n) => '<div class="row">' + n + "</div>").join("")}
`;
      $("#clear").onclick = () => {
        notices.length = 0;
        sessionStorage.removeItem("notices");
        render();
      };
    };
    render();
  }
  if (key === "player") nowPlaying(content);
  drawIcons();
  aside.scrollTop = 0;
  $("#dismiss").focus({ preventScroll: true });
}
function openPage(key) {
  if (["settings", "about", "alerts", "player", "support"].includes(key))
    return panel(key);
  hidePanel();

  if (key === "projects" || key === "exit") {
    modal.close();
    return screenTo(key === "exit" ? "intro" : "projects");
  }
  modal.dataset.page = key;
  $("h1").textContent = pages[key][0];
  $("section").innerHTML = pages[key][1];
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
aside.addEventListener("click", (event) => {
  const reset = event.target.closest(".reset-setting");
  if (!reset) return;
  const control = reset
    .closest(".preference-row")
    .querySelector("[data-setting]");
  const value = audioDefaults[control.dataset.setting] ?? defaults[control.dataset.setting];
  if (bindingLabels[control.dataset.setting]) {
    const key = control.dataset.setting;
    const other = conflict(key, value);
    if (other) saveBinding(other, settings[key]);
    saveBinding(key, value);
    control.focus({ preventScroll: true });
    $("#binding-status").textContent = other
      ? `${bindingLabels[other]} moved to ${keyName(settings[other])} to avoid a duplicate.`
      : "";
    apply();
    return;
  }
  if (control.type === "checkbox") control.checked = value;
  else control.value = value;
  control.focus({ preventScroll: true });
  control.dispatchEvent(new Event("input", { bubbles: true }));
});
function updatePreference(t, value) {
  const key = t.dataset.setting;
  t.closest(".preference-row").querySelector(".reset-setting").hidden =
    value === (audioDefaults[key] ?? defaults[key]);
  if (t.type === "range") {
    t.value = value;
    const label = sliderText(key, value);
    t.closest("label").querySelector(".slider-value").textContent = label;
    t.setAttribute("aria-valuetext", label);
  }
}
$("#volume").addEventListener("input", () => {
  if (aside.dataset.key !== "settings") return;
  for (const key of channels) {
    const control = $(`#Audio [data-setting="${key}"]`);
    if (control) updatePreference(control, preferenceValue(key));
  }
});
aside.oninput = ({ target: t }) => {
  const key = t.dataset.setting;
  if (!key) return;
  const value = t.type === "checkbox" ? t.checked : t.valueAsNumber;
  updatePreference(t, value);
  if (channels.includes(key)) return setChannel(channels.indexOf(key), value);
  if (key === "inactive") return setInactiveVolume(value);
  if (key === "legacyAudio") return localStorage.setItem(legacyKey, value);
  settings[key] = value;
  apply();
  clock();
};
document.addEventListener("click", (e) => {
  const el = e.target.closest("button");
  if (el?.dataset.page) openPage(el.dataset.page);
  if (el?.dataset.project != null) {
    const i = +el.dataset.project;
    const selected = i === project;
    if (!selected) selectProject(i);

  }
  if (el?.id === "print") window.print();
  if (el?.id === "close" || e.target === modal) modal.close();
});

const projects = Object.entries(projectData).map(([key, data]) => ({
  ...data, key, image: projectImages[key],
}));
// Playable beatmap sets follow the projects. setOf(i) is the set for row i.
const setOf = (i) => projects[i]?.map;
const legacyOrder = ["Wheel-legged biped", "ECG heart monitor", "12-key smart locker",
  "Microcontroller development board", "FREEDOM DiVE↓"];
const favorites = new Set(
  JSON.parse(localStorage.getItem("projectFavorites") || "[]")
    .map((id) => typeof id === "number" ? legacyOrder[id] : id),
);
// Each visit opens on a random project, never the first.
let project = 1 + Math.floor(Math.random() * (projects.length - 1));
let selectedMap = 0;
let mods = {
  nf: false,
  speed: 1,
  hidden: false,
  watch: false,
  easy: false,
  hard: false,
  pitch: false,
  mirror: false,
};
function activeMods() {
  return [
    mods.easy && "EZ",
    mods.nf && "NF",
    mods.hard && "HR",
    mods.speed === 1.5 && (mods.pitch ? "NC" : "DT"),
    mods.speed === 0.75 && (mods.pitch ? "DC" : "HT"),
    mods.hidden && "HD",
    mods.mirror && "MR",
    mods.watch && "AT",
  ]
    .filter(Boolean)
    .join(" · ");
}
for (const set of beatmaps)
  projects.push({
    key: set.key,
    title: set.title,
    category: "Beatmap",
    tag: set.released + " · " + set.artist,
    summary: "Play " + set.creator + "’s " + set.difficulties.length +
      " difficulties or watch the chart in autoplay.",
    facts: [["Artist", set.artist], ["Mapper", set.creator], ["BPM", String(set.bpm)],
      ["Maps", String(set.difficulties.length)]],
    map: set,
  });
for (const name of new Set(projects.map((p) => p.category)))
  $("#group").add(new Option(name, name));
let watchMotion;
function setAutoplayVisible(visible) {
  const watch = $("#watch-chart");
  if (watchMotion ? visible === !watch.inert : visible === !watch.hidden) return;
  watchMotion?.cancel();
  watchMotion = null;
  const animate = screen === "projects" && !$("#library").hidden &&
    !document.body.classList.contains("departing") && settings.motion && !reducedMotion.matches;
  watch.inert = !visible;
  watch.hidden = !visible && !animate;
  if (!animate) return;
  const rest = getComputedStyle(watch).translate;
  watchMotion = watch.animate(
    { translate: visible ? ["0 155%", rest] : [rest, "0 155%"] },
    { duration: visible ? 300 : 190, easing: visible ? "ease-out" : "ease-in" },
  );
  watchMotion.onfinish = () => {
    watch.hidden = !visible;
    watchMotion = null;
  };
  watchMotion.oncancel = e => {
    if (e.target === watchMotion) watchMotion = null;
  };
}
function updateProject(animate = false) {
  const matches = visibleProjects();
  const empty = !matches.length;
  $("#library").classList.toggle("empty", empty);
  for (const b of ["#favorite", "#random", "#music-disc"])
    $(b).disabled = empty;
  $("#matches").textContent =
    matches.length + (matches.length === 1 ? " match" : " matches");
  if (!empty && !matches.includes(project)) project = matches[0];
  const { title: name, tag, category, facts } = projects[project];
  $("#title").textContent = empty ? "No matching projects" : name;
  $("#category").textContent = empty ? "PROJECT SELECT" : category;
  const set = empty ? null : setOf(project);
  $("#byline").textContent = empty ? "" : set ? set.artist : "Ruiqian Zhang";
  $("#stats").textContent = empty
    ? "Change the search or filters to continue."
    : tag.split(" · ")[1];
  $("#metrics").innerHTML = empty
    ? ""
    : facts.slice(0, 4)
        .map(
          ([label, value]) => "<span>" + label + "<b>" + value + "</b></span>",
        )
        .join("");
  const playable = !!set;
  setSelectorBackground(set?.cover ?? null);
  // The phone selection card shows the project's picture behind its title.
  const image = !empty && projects[project].image;
  $("#library").style.setProperty("--project-image", image ? 'url("' + image + '")' : "none");
  if (playable) {
    setBeatmap(set);
    $("#library").style.setProperty("--freedom-cover", 'url("' + set.cover + '")');
  }
  if (!empty) renderDetails(projects[project], playable ? set.difficulties[selectedMap] : null, mods);
  $("#mods").hidden = false;
  setAutoplayVisible(playable);
  $("#library").classList.toggle("map-selected", playable);
  syncLoop();
  $("#mods").title = playable
    ? "Beatmap mods and autoplay"
    : "Toggle favorites only";
  // Project rows keep the current song; a beatmap switches to its preview.
  if (playable && screen === "projects") previewMap(true);
  if (playable) {
    const [label, , count, ar, circles, sliders, od, hp, color, cs] =
      set.difficulties[selectedMap];
    $("#library").style.setProperty("--map-color", color);
    $("#matches").textContent =
      matches.length === 1 ? set.difficulties.length + " difficulties" : $("#matches").textContent;
    $("#stats").innerHTML =
      '<div class="map-name"><strong>★ ' +
      set.stars[selectedMap].toFixed(2) +
      "</strong><b>" +
      label +
      "</b> mapped by " + set.creator + " " +
      activeMods() +
      "</div>";
    $("#metrics").innerHTML = [
      "Circles",
      "Sliders",
      "Spinners",
      "CS",
      "AR",
      "OD",
      "HP",
    ]
      .map(
        (key, i) =>
          "<span>" +
          key +
          "<b>" +
          [
            circles,
            sliders,
            count - circles - sliders,
            ...adjustedStats(cs, ar, od, hp, mods).map((n) => +n.toFixed(1)),
          ][i] +
          "</b></span>",
      )
      .join("");
    set.rows.forEach((row, i) =>
      row.setAttribute("aria-pressed", i === selectedMap),
    );
    refreshGrades();
  }
  $("#music-disc").setAttribute(
    "aria-label",
    playable ? (mods.watch ? "Watch selected difficulty" : "Play selected difficulty") : "Open selected project",
  );
  $("#favorite").setAttribute("aria-pressed", favorites.has(projects[project].key));
  $("#favorite").title = favorites.has(projects[project].key)
    ? "Remove from favorites"
    : "Favorite this " + (playable ? "beatmap" : "project");
  listProjects(matches, animate === true);
}
$("#freedom").addEventListener("previewchange", () => {
  if (playerOpen()) nowPlaying();
});
// The Music button opens a now-playing card: cover, title, transport controls
// and progress, with the list of beatmap sets folded underneath.
let listOpen = false,
  listSlide = null,
  progressTimer = 0;
const playerOpen = () => !aside.hidden && aside.dataset.key === "player";
function nowPlaying(content = $("#panel")) {
  listSlide?.cancel();
  listSlide = null;
  const set = currentBeatmap();
  const paused = musicLabel() === "Play music";
  content.innerHTML = `<div class="np-card" style="--cover:url('${set.cover}')">
 <div class="np-title"><b>${set.title}</b><span>${set.artist}</span></div>
 <div class="np-controls">
 <button id="np-shuffle" title="Shuffle: ${shuffle ? "on" : "off"}" aria-pressed="${shuffle}"><i data-lucide="shuffle"></i></button>
 <span><button id="np-previous" title="Previous beatmap"><i data-lucide="skip-back"></i></button>
 <button id="np-toggle" title="${paused ? "Play" : "Pause"}"><i data-lucide="${paused ? "play" : "pause"}"></i></button>
 <button id="np-next" title="Next beatmap"><i data-lucide="skip-forward"></i></button></span>
 <button id="np-list" title="Beatmap list" aria-expanded="${listOpen}"><i data-lucide="menu"></i></button>
 </div>
 <div class="np-progress" role="slider" aria-label="Song position" tabindex="0"><i></i></div></div>
 <div class="np-songs" ${listOpen ? "" : "hidden"}>${playlist.map((s) => `<button data-play-set="${beatmaps.indexOf(s)}" aria-current="${s === set}">${s.title}<span>${s.artist}</span></button>`).join("")}</div>`;
  drawIcons();
  showProgress();
  clearInterval(progressTimer);
  progressTimer = setInterval(() => (playerOpen() ? showProgress() : clearInterval(progressTimer)), 250);
}
// The song list slides down from behind the card, and back up to close.
function toggleList() {
  const list = $(".np-songs");
  listOpen = !listOpen;
  $("#np-list").setAttribute("aria-expanded", listOpen);
  if (!settings.motion || reducedMotion.matches) {
    listSlide?.cancel();
    listSlide = null;
    list.hidden = !listOpen;
    return;
  }
  if (listSlide) listSlide.reverse();
  else {
    list.hidden = false;
    listSlide = list.animate(
      { translate: ["0 calc(-100% - 8px)", "0 0"], opacity: [0, 1] },
      { duration: 260, easing: "cubic-bezier(.2, .8, .3, 1)" },
    );
    if (!listOpen) listSlide.reverse();
  }
  listSlide.onfinish = () => {
    if (!listOpen) list.hidden = true;
    listSlide = null;
  };
}
function showProgress() {
  const bar = $(".np-progress i");
  if (bar) bar.style.width = previewProgress() * 100 + "%";
}
function playSet(set) {
  if (screen === "projects")
    return selectProject(projects.findIndex((p) => p.map === set));
  setBeatmap(set);
  previewMap(true);
  if (playerOpen()) nowPlaying();
}
// The playlist runs A to Z by title (ignoring case and leading punctuation).
// beatmaps keeps its own order: freedom.js relies on the first two entries.
const sortTitle = (set) => set.title.replace(/^[^\p{L}\p{N}]+/u, "");
const playlist = [...beatmaps].sort((a, b) =>
  sortTitle(a).localeCompare(sortTitle(b), undefined, { sensitivity: "base" }),
);
// Shuffle plays the songs in rounds: each song once, in random order, before
// any repeats; a new round never starts with the song playing. Off, songs
// play in playlist order. Previous retraces the songs shuffle played, then
// falls back to playlist order.
let shuffle = localStorage.getItem("musicShuffle") === "true";
const played = [];
const heard = new Set(); // this round, including the song playing
function nextSet() {
  const current = currentBeatmap();
  if (shuffle && playlist.length > 1) {
    heard.add(current);
    let fresh = playlist.filter((s) => !heard.has(s));
    if (!fresh.length) {
      heard.clear();
      heard.add(current);
      fresh = playlist.filter((s) => s !== current);
    }
    return fresh[Math.floor(Math.random() * fresh.length)];
  }
  return playlist[(playlist.indexOf(current) + 1) % playlist.length];
}
function stepSet(step, play = playSet) {
  const current = currentBeatmap();
  if (step > 0) {
    played.push(current);
    if (played.length > 50) played.shift();
    return play(nextSet());
  }
  const back = shuffle && played.pop();
  const i = playlist.indexOf(current) - 1;
  play(back || playlist[(i + playlist.length) % playlist.length]);
}
// Loop the selector's preview of the selected beatmap; elsewhere a finished
// song moves on to the next one.
function syncLoop() {
  loopPreview(screen === "projects" && $("#library").classList.contains("map-selected"));
}
$("#freedom").addEventListener("previewended", () =>
  // In the selector a project row is selected (a beatmap loops), so switch
  // the song without selecting the beatmap's row.
  stepSet(1, (set) => {
    setBeatmap(set);
    previewMap(true);
    if (playerOpen()) nowPlaying();
  }),
);
aside.addEventListener("click", (event) => {
  const progress = event.target.closest(".np-progress");
  if (progress) {
    const box = progress.getBoundingClientRect();
    return seekPreview((event.clientX - box.left) / box.width);
  }
  const button = event.target.closest("[data-play-set], [id^=np-]");
  if (!button) return;
  if (button.dataset.playSet) return playSet(beatmaps[+button.dataset.playSet]);
  if (button.id === "np-toggle") togglePreview();
  if (button.id === "np-previous") stepSet(-1);
  if (button.id === "np-next") stepSet(1);
  if (button.id === "np-shuffle") {
    shuffle = !shuffle;
    played.length = 0;
    heard.clear();
    localStorage.setItem("musicShuffle", shuffle);
    button.setAttribute("aria-pressed", shuffle);
    button.title = "Shuffle: " + (shuffle ? "on" : "off");
  }
  if (button.id === "np-list") toggleList();
});
upright.addEventListener("change", () => {
  if (screen === "projects") updateProject();
});
function visibleProjects() {
  const query = $("#search").value.trim().toLowerCase();
  const sort = $("#sort").value;
  const ids = projects
    .map((_, i) => i)
    .filter(
      (i) =>
        (!$("#group").value || projects[i].category === $("#group").value) &&
        [projects[i].key, projects[i].category, projects[i].field ?? "", projects[i].title, projects[i].tag, projects[i].summary, ...(projects[i].tools ?? []), ...projects[i].facts.flat()]
          .join(" ")
          .toLowerCase()
          .includes(query) &&
        (sort !== "Favorites" || favorites.has(projects[i].key)),
    );
  if (sort === "Title")
    ids.sort((a, b) => projects[a].title.localeCompare(projects[b].title));
  if (sort === "Newest")
    ids.sort(
      (a, b) =>
        Date.parse(projects[b].tag.split(" · ")[0]) -
        Date.parse(projects[a].tag.split(" · ")[0]),
    );
  return ids;
}

function selectMap(set, index) {
  if (set === setOf(project) && index === selectedMap) return showProject();
  set.pick = index;
  selectProject(projects.findIndex((p) => p.map === set));
  set.rows[index].focus({ preventScroll: true });
}
$("#freedom").addEventListener("chartchange", (e) => {
  if (setOf(project) && screen === "projects") {
    selectedMap = setOf(project).pick = e.detail;
    updateProject();
  }
});
function refreshGrades() {
  const set = setOf(project);
  set.rows.forEach((row, i) => {
    const badge = row.querySelector(".chart-grade");
    const map = set.difficulties[i];
    let best;
    try {
      best = JSON.parse(localStorage.getItem("rui.results." + map[1]))?.[0];
    } catch {
      // Ignore damaged records.
    }
    badge.hidden = !Number.isFinite(best?.accuracy);
    row.classList.toggle("graded", !badge.hidden);
    if (badge.hidden) return;
    function paintGrade(score) {
      const grade = gradeFor(score, map[2]);
      const medal = medalFor(grade, score.mods);
      badge.dataset.grade = badge.textContent = grade;
      badge.dataset.medal = medal;
      badge.title = medal ? medal + " " + grade : grade;
    }
    paintGrade(best);
    if (missingReplayStats(best)) {
      recoverReplayStats(map, best).then(stats => paintGrade({ ...best, ...stats }));
    }
  });
}
// Build one seamless tile per child row. Only the painted layer moves,
// so scrolling or changing the selection never regenerates its pattern.
function triangleTile(color) {
  let paths = "";
  for (let i = 0; i < 13; i++) {
    const x = 80 + Math.floor(Math.random() * 640);
    const y = Math.floor(Math.random() * 180);
    const half = Math.round((i % 2 ? 12 : 42) + Math.random() * 34);
    const height = Math.round(half * Math.sqrt(3));
    const triangle = top => `M${x} ${top}l${half} ${height}h-${2 * half}Z`;
    paths += triangle(y);
    if (y + height > 180) paths += triangle(y - 180);
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="180"><path d="${paths}" fill="none" stroke="${color}" stroke-width="1.4"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
function addTrianglePattern(row, color) {
  row.style.setProperty("--accent", color);
  const pattern = document.createElement("i");
  pattern.className = "chart-pattern";
  pattern.setAttribute("aria-hidden", "true");
  pattern.style.setProperty("--tile", triangleTile(color));
  pattern.style.setProperty("--rise", 8 + Math.random() * 8 + "s");
  row.prepend(pattern);
}
for (const set of beatmaps) set.rows = set.difficulties.map(([label, , , , , , , , color], index) => {
  const { stars } = set;
  const row = document.createElement("button");
  if (stars[index] >= 6.5) row.style.setProperty("--badge-ink", "#ffdf62");
  const strip = Array.from({ length: 10 }, (_, slot) => {
    const fraction = Math.min(1, Math.max(0, stars[index] - slot));
    return '<i style="--fill:' + fraction.toFixed(2) + '"></i>';
  }).join("");
  row.innerHTML =
    '<em class="chart-grade" hidden></em><span><b>' +
    label +
    "</b> mapped by " + set.creator + "</span><small><strong>★ " +
    stars[index].toFixed(2) +
    '</strong><span aria-hidden="true">' +
    strip +
    "</span></small>";
  addTrianglePattern(row, color);
  row.onclick = () => selectMap(set, index);
  return row;
});
// A row's artwork fades in once its image has decoded, instead of popping
// in (style.css .row-art.loaded). Each URL is decoded once and the result
// shared; rows are built once and only reordered, so none fades twice.
const decoded = new Map();
function showWhenLoaded(art, url) {
  if (!url) return art.classList.add("loaded");
  if (!decoded.has(url)) {
    const image = new Image();
    image.src = url;
    // A broken image still shows the row's tint rather than staying bare.
    decoded.set(url, image.decode().catch(() => {}));
  }
  decoded.get(url).then(() => art.classList.add("loaded"));
}
const rows = projects.map(({ title, tag, image }, i) => {
  const button = document.createElement("button");
  button.dataset.project = i;
  if (image) button.style.setProperty("--project-image", 'url("' + image + '")');
  const entry = document.createElement("div");
  button.innerHTML =
    '<span class="tab">›</span><span class="row-art"><b>' +
    title +
    "</b><span>" +
    // A project's discipline reads better here than its shared category.
    (projects[i].field ?? projects[i].category) +
    "</span><small>" +
    tag.split(" · ")[0] +
    "</small></span>";
  const set = setOf(i);
  showWhenLoaded(button.querySelector(".row-art"), set ? set.cover : image);
  if (set) {
    const charts = document.createElement("div");
    entry.className = "beatmap-entry";
    entry.style.setProperty("--freedom-cover", 'url("' + set.cover + '")');
    button.querySelector(".row-art span").textContent = set.artist;
    button.querySelector(".row-art small").innerHTML =
      '<strong>BEATMAP</strong><i class="mode-dot" aria-hidden="true"></i>' +
      set.difficulties.map(([label, , , , , , , , color]) =>
        '<i class="difficulty-dot" style="background:' + color + '" title="' + label + '"></i>'
      ).join("");
    charts.className = "chart-list";
    charts.append(...set.rows);
    entry.append(button, charts);
    return entry;
  }
  entry.className = "project-entry";
  const hue = [250, 186, 332, 84, 320][i % 5];
  const child = document.createElement("button");
  child.className = "project-child";
  child.setAttribute("aria-haspopup", "dialog");
  child.setAttribute("aria-label", "View project " + title);
  const { tools, facts } = projects[i];
  const [label, value] = facts[0];
  const stars = '<i style="--fill:1"></i>'.repeat(tools.length);
  child.innerHTML = `<span>${tag.split(" · ")[1]}</span>
    <small><strong>★ ${tools.length} tools</strong><span aria-hidden="true">${stars}</span>
    <em>${label} · ${value}</em></small><b>View project ›</b>`;
  addTrianglePattern(child, `hsl(${hue} 90% 76%)`);
  child.onclick = () => {
    if (project === i) showProject();
  };
  entry.append(button, child);
  return entry;
});
const reset = document.createElement("button");
reset.textContent = "Clear filters";
reset.id = "reset-filters";
reset.onclick = () => {
  $("#search").value = "";
  $("#group").value = "";
  $("#sort").selectedIndex = 0;
  filterBadge();
  updateProject();
  $("#search").focus();
};
const list = $("#projects");
const stack = document.createElement("div");
stack.className = "project-stack";
const carousel = createCarousel(list, stack, () => settings.motion && !reducedMotion.matches);
const wheelSpeed = 0.35;
let remainder = 0;
let glideFrame = 0,
  destination = 0;
function stopGlide() {
  remainder = 0;
  cancelAnimationFrame(glideFrame);
  glideFrame = 0;
}
list.addEventListener("pointerdown", stopGlide);
list.addEventListener(
  "wheel",
  (event) => {
    if (event.ctrlKey || !event.deltaY || !carousel.cards.length) return;
    event.preventDefault();
    const unit =
      event.deltaMode === 1
        ? 16
        : event.deltaMode === 2
          ? list.clientHeight
          : 1;
    const start = glideFrame ? destination : list.scrollTop + remainder;
    destination = Math.max(
      0,
      Math.min(
        list.scrollHeight - list.clientHeight,
        start + event.deltaY * unit * wheelSpeed,
      ),
    );
    if (!settings.motion || reducedMotion.matches) {
      stopGlide();
      list.scrollTop = destination;
      remainder = destination - list.scrollTop;
      return;
    }
    if (glideFrame) return;
    let last = performance.now();
    function glide(now) {
      const gap = destination - list.scrollTop;
      if (Math.abs(gap) < 2) {
        list.scrollTop = destination;
        remainder = destination - list.scrollTop;
        glideFrame = 0;
        return;
      }
      const step = gap * (1 - Math.exp(-Math.max(1, now - last) / 95));
      list.scrollTop += Math.sign(gap) * Math.max(1, Math.abs(step));
      last = now;
      glideFrame = requestAnimationFrame(glide);
    }
    glideFrame = requestAnimationFrame(glide);
  },
  { passive: false },
);
function listProjects(ids, animate) {
  stopGlide();
  $("#mods").setAttribute(
    "aria-pressed",
    setOf(project)
      ? !!activeMods()
      : $("#sort").value === "Favorites",
  );
  const visible = ids.map((i) => {
    const row = rows[i];
    row.setAttribute("aria-current", i === project);
    row.classList.toggle("saved", favorites.has(projects[i].key));
    row.lastElementChild.inert = i !== project;
    row.firstElementChild.tabIndex = i === project ? 0 : -1;
    row.firstElementChild.setAttribute("aria-expanded", i === project);
    return row;
  });
  const content = ids.length ? stack : reset;
  if (list.firstElementChild !== content) list.replaceChildren(content);
  carousel.update(visible, rows[project], setOf(project) ? selectedMap : 0, animate);
}
$("#group").onchange = $("#search").oninput = updateProject;
$("#sort").onchange = updateProject;
// On upright phones the details live in a sheet: tap the selection card or
// swipe it up to open, swipe down, tap outside or press Escape to close.
function setSheet(open) {
  $("#library").classList.toggle("sheet-open", open);
  $("#sheet-toggle").setAttribute("aria-expanded", open);
  $("#sheet-toggle").setAttribute("aria-label", open ? "Hide details" : "Show details");
  if (!open) $("#library .details").scrollTop = 0;
}
const sheetOpen = () => $("#library").classList.contains("sheet-open");
$("#sheet-toggle").onclick = () => setSheet(!sheetOpen());
$("#library").addEventListener("click", (e) => {
  if (!sheetOpen() || e.target.closest(".details")) return;
  e.preventDefault();
  e.stopPropagation();
  setSheet(false);
}, true);
{
  let startY = null;
  const details = $("#library .details");
  details.addEventListener("pointerdown", (e) => (startY = e.clientY), { passive: true });
  details.addEventListener("pointerup", (e) => {
    if (startY === null || !matchMedia("(orientation: portrait) and (max-width: 760px)").matches) return;
    const dy = e.clientY - startY;
    startY = null;
    if (dy < -40 && !sheetOpen()) setSheet(true);
    else if (dy > 60 && sheetOpen() && details.scrollTop <= 0) setSheet(false);
  });
}
// On phones, Sort and Group fold behind a button beside the search; its badge
// counts the filters that differ from the defaults.
$("#filter-toggle").onclick = () => {
  const open = $(".filters").classList.toggle("open");
  $("#filter-toggle").setAttribute("aria-expanded", open);
};
function filterBadge() {
  const count = ($("#sort").selectedIndex > 0) + !!$("#group").value;
  const badge = $("#filter-toggle b");
  badge.hidden = !count;
  badge.textContent = count || "";
}
for (const el of ["#sort", "#group"]) $(el).addEventListener("change", filterBadge);
let priorSort = "Collection";
$("#mods").onclick = () => {
  const set = setOf(project);
  if (set && visibleProjects().length) {
    const [, , , ar, , , od, hp, , cs] = set.difficulties[selectedMap];
    return import("../game/mods.js").then(({ openMods }) =>
      openMods(
        mods,
        (next) => {
          mods = next;
          updateProject();
        },
        { cs, ar, od, hp, stars: set.stars[selectedMap], bpm: set.bpm },
        settings.motion,
        // The panel keeps this bar in view; its Back and Mods close it.
        $(".actions"),
      ),
    );
  }
  const sort = $("#sort");
  if (sort.value === "Favorites") sort.value = priorSort;
  else {
    priorSort = sort.value;
    sort.value = "Favorites";
  }
  updateProject();
};
// A ranking entry with a saved replay opens its results screen.
$("#preview").addEventListener("click", async (e) => {
  const row = e.target.closest(".rank-row");
  const set = setOf(project);
  if (!row || row.disabled || !set) return;
  let entry;
  try {
    const id = set.difficulties[selectedMap][1];
    entry = JSON.parse(localStorage.getItem("rui.results." + id) || "[]")
      .filter((s) => Number.isFinite(s?.score) && Number.isFinite(s.accuracy))[row.dataset.index];
  } catch {}
  if (!entry) return;
  uiCue("confirm");
  row.disabled = true;
  await openRecord(settings, set, selectedMap, set.stars[selectedMap], entry);
  row.disabled = false;
});
$("#music-disc").onclick = showProject;
$("#watch-chart").onclick = () => {
  const set = setOf(project);
  if (!set) return;
  uiCue("confirm");
  openBeatmap(settings, set, selectedMap, { ...mods, watch: true }, set.stars[selectedMap]);
};
function showProject() {
  if (!visibleProjects().includes(project)) return;
  uiCue("confirm");
  const set = setOf(project);
  if (set)
    return openBeatmap(settings, set, selectedMap, mods, set.stars[selectedMap]);
  const entry = projects[project];
  openProjectPanel({
    ...entry,
    motion: settings.motion,
    favorite: favorites.has(entry.key),
    onFavorite: () => toggleFavorite(entry),
  });
}
function toggleFavorite(entry) {
  const saved = !favorites.has(entry.key);
  if (saved) favorites.add(entry.key);
  else favorites.delete(entry.key);
  notify(entry.title + (saved ? " added to favorites" : " removed from favorites"));
  localStorage.setItem("projectFavorites", JSON.stringify([...favorites]));
  updateProject();
  return saved;
}
$("#favorite").onclick = () => toggleFavorite(projects[project]);
function selectProject(i, cue = i === project ? "difficulty" : "expand") {
  const focusCard = document.activeElement?.closest(".project-stack");
  uiCue(cue);
  project = i;
  // Each set remembers its own selected difficulty.
  selectedMap = setOf(i)?.pick ?? 0;
  updateProject(true);
  const row = rows[i];
  if (focusCard)
    (setOf(i) ? setOf(i).rows[selectedMap] : row.firstElementChild).focus({
      preventScroll: true,
    });
}
$("#random").onclick = () => {
  const others = visibleProjects().filter((i) => i !== project);
  selectProject(
    others[Math.floor(Math.random() * others.length)] ?? visibleProjects()[0],
    "random",
  );
};
let screen;
installMixer(
  () =>
    $("#freedom[open]") ||
    (screen !== "projects" && aside.hidden && !modal.open),
  value => uiCue("volume", value),
);
let returnAnimations = [];
let entryAnimations = [];
function enterProjects() {
  // One easing curve across the entire handoff, including the card fold.
  const timing = { duration: 440, easing: "cubic-bezier(.26,.1,.23,1)" };
  function move(element, from, to = "none") {
    const animation = element.animate({ transform: [from, to] }, timing);
    entryAnimations.push(animation);
  }
  const exit = $(".menu-row").animate(
    {
      transform: ["translateX(0) scale(1)", "translateX(-32vw) scale(.49)"],
      opacity: [1, 0],
    },
    { ...timing, fill: "forwards" },
  );
  entryAnimations.push(
    exit,
    $("#menu-tip").animate({ opacity: [1, 0] }, timing),
    $("#library").animate({ opacity: [0, 1] }, timing),
  );
  exit.onfinish = () => {
    if (!entryAnimations.includes(exit)) return;
    document.body.classList.remove("departing");
    exit.cancel();
    entryAnimations = [];
  };
  move($(".details"), "translateX(-7vw)");
  move($(".filters"), "translateX(7vw)");
  if (phoneLayout.matches) {
    // Upright, the filters box dissolves into the grid: move the search.
    if (getComputedStyle($(".filters")).display === "contents")
      move($(".filters .query"), "translateX(7vw)");
    // On phones Mods and Random sit beside the search, so they slide in with
    // it; only Back (and Autoplay) rise from the bottom.
    for (const button of $(".actions").children) {
      const sideways = button.matches("#mods, #random");
      if (button.hidden || button.id === "music-disc") continue;
      move(
        button,
        (sideways ? "translateX(7vw)" : "translateY(160%)") + " skew(var(--slant))",
        "skew(var(--slant))",
      );
    }
    // Upright, the bottom bar is drawn by .actions::before; it rises too.
    if (getComputedStyle($(".actions")).display === "contents")
      entryAnimations.push($(".actions").animate(
        { transform: ["translateY(100%)", "none"] },
        { ...timing, pseudoElement: "::before" },
      ));
  } else {
    move($(".actions"), "translateY(175%)");
    document.querySelectorAll(".action-tab").forEach((button, i) => {
      move(
        button,
        "translateY(" + (25 + i * 25) + "%) skew(var(--slant))",
        "skew(var(--slant))",
      );
    });
  }
  move($("#music-disc"), "translateY(120%)");
  const center = list.scrollTop + list.clientHeight / 2;
  for (const { row, top } of carousel.cards) {
    const distance = top - center;
    if (Math.abs(distance) > list.clientHeight) continue;
    const fold = -(list.clientHeight * 0.39 + distance * 0.68);
    move(row, "translateY(" + fold + "px) scaleY(.44)");
    // Fold each child row under its header. Transforming the chart list
    // itself would make it the containing block of its absolutely positioned
    // difficulties, pushing them a row too low until the animation ends.
    if (row.getAttribute("aria-current") === "true") {
      const group = row.lastElementChild;
      for (const child of group.matches("button") ? [group] : group.children)
        move(child, "translateY(-95%)");
    }
  }
}
function slideBack(library) {
  const timing = {
    duration: 440,
    easing: "cubic-bezier(.32, 0, .16, 1)",
  };
  // Only the backdrop fades. The bottom controls travel straight down.
  const outgoing = $(".selector-background").animate(
    { opacity: [1, 0] }, { ...timing, fill: "forwards" },
  );
  const down = phoneLayout.matches
    ? [...library.querySelectorAll("#back, #watch-chart, #music-disc")]
    : [$(".actions"), $("#music-disc")];
  // The panels slide off to the right. On phones Mods and Random sit beside
  // the search, so they go with the list, as they came in with it.
  const across = [...library.querySelectorAll(".details, .collection")];
  if (phoneLayout.matches) across.push(...library.querySelectorAll("#mods, #random"));
  // Upright, the bottom bar is .actions::before (.actions has no box of its
  // own there), so it goes down with Back.
  const barDown = phoneLayout.matches &&
    getComputedStyle($(".actions")).display === "contents"
    ? [$(".actions").animate({ transform: ["none", "translateY(100%)"] },
      { ...timing, pseudoElement: "::before" })]
    : [];
  // A display: contents box (upright phones dissolve the list column into
  // the grid) has nothing to move, so move what it holds instead.
  const boxes = el =>
    getComputedStyle(el).display === "contents" ? [...el.children].flatMap(boxes) : [el];
  // Slide from wherever the box already sits, not from zero.
  const slideRight = el => {
    const [x = "0px", y = "0px"] = getComputedStyle(el).translate.replace("none", "0px").split(" ");
    return el.animate(
      { translate: [x + " " + y, "calc(" + x + " + 100vw) " + y], opacity: [1, 0] },
      timing,
    );
  };
  returnAnimations = [
    outgoing,
    ...barDown,
    ...across.flatMap(boxes).map(slideRight),
    ...down.filter(el => !el.hidden).map(el =>
      el.animate({ translate: [getComputedStyle(el).translate, "0 175%"] }, timing)),
    $(".menu-row").animate(
      { translate: ["-100vw 0", "0 0"], opacity: [0, 1] },
      timing,
    ),
    $("#menu-tip").animate({ opacity: [0, 1] }, timing),
  ];
  outgoing.onfinish = () => {
    if (!returnAnimations.includes(outgoing)) return;
    library.hidden = true;
    outgoing.cancel();
    returnAnimations = [];
  };
}
const menuTips = [
  "Choose Play or tap the rosu! circle to explore my projects.",
  "Select a project, then open the highlighted row beneath it for details.",
  "Tap the heart on a project to save it, then use Mods to see your favorites.",
  "Open Browse to find my résumé and contact details.",
];
let tipIndex = 0;
// The intro and main menu play the most recent beatmap set, circles! at first.
// Browsers allow it to start only after the first click or key, which the
// intro asks for.
function playMenuMusic(gesture = false) {
  // The music starts with the intro's click or key (freedom.js doesn't ask
  // before one) and fades in slowly from silence. If it was paused, restart it.
  if (gesture && previewPaused()) previewMap(false, true);
  previewMap(true, false, gesture ? 1400 : 200);
}
function screenTo(next) {
  if (next !== "projects") setSheet(false);
  if (next === "menu" && screen !== next) {
    $("#menu-tip span").textContent = menuTips[tipIndex++ % menuTips.length];
    // The intro's first-load swell (motion.css) plays only until this point.
    document.body.classList.add("toured");
  }
  carousel.stop();
  stopGlide();
  const leavingMenu = screen === "menu" && next === "projects";
  const startMusic = screen === "intro" && next === "menu";
  const animate = settings.motion && !reducedMotion.matches;
  for (const animation of entryAnimations) animation.cancel();
  entryAnimations = [];
  for (const animation of returnAnimations) animation.cancel();
  returnAnimations = [];
  const returning = screen === "projects" && next === "menu" && animate;
  screen = next;
  syncLoop();
  if (next !== "projects") playMenuMusic(startMusic);
  hidePanel();
  const intro = next === "intro",
    projects = next === "projects";
  document.body.classList.toggle("collapsed", intro);
  // The big-logo intro always sits on black; the wallpaper fades in after.
  document.body.classList.toggle("unlit", intro);
  document.body.classList.toggle("selecting", projects);
  document.body.classList.toggle("departing", leavingMenu && animate);
  if (startMusic && animate) {
    $("#disc").animate(
      [{ filter: "brightness(1.46)" }, { filter: "brightness(1)" }],
      { duration: 270, easing: "ease-out" },
    );
  }
  $("header").inert = intro;
  $("nav").inert = intro;
  $("main").inert = projects;
  const library = $("#library");
  library.hidden = !projects && !returning;
  if (returning) slideBack(library);
  $("#disc").setAttribute("aria-expanded", !intro);
  $("#disc").setAttribute(
    "aria-label",
    intro ? "Open main menu" : "Open project selection",
  );
  if (projects) {
    updateProject();
    if (leavingMenu && animate) enterProjects();
    const target = setOf(project)
      ? setOf(project).rows[selectedMap]
      : rows[project]?.lastElementChild;
    (visibleProjects().length ? target : $("#search")).focus({
      preventScroll: true,
    });
  } else if (!intro) $("#disc").focus({ preventScroll: true });
}
screenTo("intro");
$("#disc").onclick = () => screenTo(screen === "intro" ? "menu" : "projects");
// On the intro, the first click, tap or key anywhere opens the menu, exactly
// like clicking the circle, without activating whatever lies beneath it. The
// global pointerdown listener in sounds.js has already unlocked audio.
const introOpen = () =>
  screen === "intro" && aside.hidden && !modal.open &&
  !document.querySelector("#freedom[open]");
document.addEventListener("click", (e) => {
  // Setup code clicks controls programmatically; only a person advances.
  if (!e.isTrusted || !introOpen()) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  if (!e.target.closest?.("#disc")) uiCue("press");
  screenTo("menu");
}, true);
document.addEventListener("keydown", (e) => {
  if (!e.isTrusted || !introOpen() || e.repeat || e.ctrlKey || e.metaKey || e.altKey ||
    ["Shift", "Control", "Alt", "Meta", "Escape", "Tab"].includes(e.key)) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  menuSound();
  screenTo("menu");
}, true);
$("#home").onclick = () => screenTo(screen === "projects" ? "menu" : "intro");
$("#back").onclick = () => {
  const game = $("#freedom[open]");
  if (game) game.close();
  else screenTo("menu");
};
// Left and Right step between parent rows (projects and beatmap sets) in the
// visible, filtered list, wrapping at both ends. Holding one repeats.
const parentKeys = ["ArrowLeft", "ArrowRight"];
document.onkeydown = (e) => {
  if (modal.open || document.querySelector("#freedom[open]")) return;
  if (e.repeat && !(screen === "projects" && parentKeys.includes(e.key)))
    return;
  if (!aside.hidden) {
    if (e.key === "Escape") {
      uiCue("back");
      if ($("#keys:not([hidden])")) $("#key-back").click();
      else closePanel();
    }
    return;
  }
  if (e.key === "Escape" && sheetOpen()) return setSheet(false);
  if (e.key === "Escape") {
    if (screen !== "intro") uiCue("back");
    return screenTo(screen === "projects" ? "menu" : "intro");
  }

  if (
    screen === "projects" &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey &&
    !e.target.matches("input,select") &&
    e.key.length === 1 &&
    e.key !== " "
  ) {
    $("#search").focus();
    return;
  }
  if (screen === "projects" && e.target === $("#search") && e.key === "Enter") {
    showProject();
    return;
  }
  if (
    e.target.matches("input,select") &&
    !(e.target === $("#search") && ["ArrowUp", "ArrowDown"].includes(e.key))
  )
    return;
  if (screen === "projects" && ["ArrowUp", "ArrowDown"].includes(e.key)) {
    e.preventDefault();
    const ids = visibleProjects();
    const diff = selectedMap + (e.key === "ArrowDown" ? 1 : -1);
    const set = setOf(project);
    if (set && ids.length && set.difficulties[diff])
      return selectMap(set, diff);
    const next = ids.indexOf(project) + (e.key === "ArrowDown" ? 1 : -1);
    if (ids[next] !== undefined) selectProject(ids[next]);
  }
  if (
    screen === "projects" &&
    parentKeys.includes(e.key) &&
    !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey &&
    !sheetOpen()
  ) {
    e.preventDefault();
    const ids = visibleProjects();
    if (!ids.length) return;
    const step = e.key === "ArrowRight" ? 1 : -1;
    const at = ids.indexOf(project);
    const next = at < 0
      ? (step > 0 ? 0 : ids.length - 1)
      : (at + step + ids.length) % ids.length;
    // A wheel glide still under way would fight the selection's scroll.
    stopGlide();
    // Onto a set: its remembered (or first) difficulty, as a click on its row.
    selectProject(ids[next]);
  }
  if (e.code === "Space" && document.activeElement === document.body) {
    e.preventDefault();
    menuSound();
    if (screen === "intro") screenTo("menu");
    else panel("player");
  }
};
// Edit the text node in place: replacing it each second inserts a node under
// <body>, which restyles ~300 elements through body-level :has() rules
// (about 20 ms, a hitch once a second during gameplay).
const clockText = $("time").appendChild(document.createTextNode(""));
function clock() {
  clockText.data = new Date().toLocaleTimeString("en-US", {
    hour12: !settings.hour24,
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  });
}
clock();
// Like the rest of the page, the clock stops while the page is hidden.
let clockTimer = setInterval(clock, 1000);
document.addEventListener("visibilitychange", () => {
  clearInterval(clockTimer);
  if (document.hidden) return;
  clock();
  clockTimer = setInterval(clock, 1000);
});
apply();
drawIcons();
const snow = $("#snow").getContext("2d"),
  menuRing = $("#spectrum").getContext("2d"),
  projectRing = $("#project-spectrum").getContext("2d");
const gameDialog = $("#freedom");
// Page-wide state lives in classes on <body>, never in body-level :has()
// rules: with those, every node inserted or [hidden] toggled anywhere under
// <body> (each hit during play) restyled ~300 elements, 17-29 ms.
// body.playing mirrors the game dialog's open attribute (preparation, play,
// pause and results).
const syncPlaying = () =>
  document.body.classList.toggle("playing", gameDialog.open);
new MutationObserver(syncPlaying).observe(gameDialog, {
  attributes: true,
  attributeFilter: ["open"],
});
syncPlaying();
// body.hint-band backs the toolbar hints (style.css body::after): on while a
// hint shows or a toolbar button is held down, where :active would match.
{
  const hint = $("#hint");
  let pressed = false;
  const band = () =>
    document.body.classList.toggle("hint-band", !hint.hidden || pressed);
  new MutationObserver(band).observe(hint, {
    attributes: true,
    attributeFilter: ["hidden"],
  });
  const press = (target) => {
    if (!target.closest?.("header button")) return;
    pressed = true;
    band();
  };
  const release = () => {
    if (!pressed) return;
    pressed = false;
    band();
  };
  $("header").addEventListener("pointerdown", (e) => {
    if (e.button === 0) press(e.target);
  });
  // Space holds a focused button :active as well.
  $("header").addEventListener("keydown", (e) => {
    if (e.key === " " && !e.repeat) press(e.target);
  });
  for (const type of ["pointerup", "pointercancel", "blur"])
    addEventListener(type, release);
  addEventListener("keyup", (e) => e.key === " " && release());
  band();
}
$("#music-disc .face").prepend($("#disc .triangles").cloneNode(true));
const flakes = Array.from({ length: 110 }, () => [
  Math.random(),
  Math.random(),
  Math.random() * 2.5 + 0.6,
]);
// 90 bars per half ring, mirrored. Each bar reads a log-spaced band of the
// analyser, from the bass up to about 11 kHz, so the lows aren't crammed
// into a few bars.
// Each band starts at least one bin after the last, so no two bars repeat.
const bands = [];
for (let i = 0; i <= 90; i++)
  bands.push(Math.max((bands[i - 1] ?? 0) + 1, Math.round(2.6 * 1.05 ** i)));
const bars = 180,
  peaks = new Float32Array(90),
  sorted = new Float32Array(90);
let ringDrawn = true;
let last = -100;
function frame(ms) {
  requestAnimationFrame(frame);
  // The opaque player covers both canvases. Keep the GPU free for the field.
  if (gameDialog.open || ms - last < 32) return;
  last = ms;
  const t = settings.motion && !reducedMotion.matches ? ms / 1000 : 0;
  if (snow.canvas.width !== innerWidth || snow.canvas.height !== innerHeight) {
    snow.canvas.width = innerWidth;
    snow.canvas.height = innerHeight;
  }
  snow.clearRect(0, 0, innerWidth, innerHeight);
  snow.fillStyle = "#fff9";
  if (settings.snow)
    for (const [x, y, r] of flakes) {
      snow.beginPath();
      snow.arc(
        x * innerWidth + 20 * Math.sin(t * 0.6 + y * 20),
        (y * innerHeight + t * r * 10) % innerHeight,
        r,
        0,
        Math.PI * 2,
      );
      snow.fill();
    }
  const ring = screen === "projects" ? projectRing : menuRing;
  if (ring === projectRing && !ring.canvas.offsetWidth) return;
  const spectrum = previewSpectrum();
  // Nothing playing: leave the ring empty and let the circle pulse alone.
  if (!spectrum) {
    if (ringDrawn) {
      menuRing.clearRect(0, 0, 900, 900);
      projectRing.clearRect(0, 0, 900, 900);
      ringDrawn = false;
    }
    return;
  }
  ringDrawn = true;
  ring.clearRect(0, 0, 900, 900);
  ring.save();
  ring.translate(450, 450);
  ring.fillStyle = screen === "intro" ? "#fff3e66e" : "#ffffff49";
  const angle = (2 * Math.PI) / bars;
  for (let band = 0; band < 90; band++) {
    let peak = 0;
    for (let b = bands[band]; b < bands[band + 1]; b++)
      peak = Math.max(peak, spectrum[b]);
    // Treble is quieter than bass, so lift the upper bands a little.
    peaks[band] = peak * (1 + band / 150);
  }
  // Contrast against this frame: the quieter 45% of the bands vanishes
  // and the rest stretch up to the loudest band, so peaks stand apart even
  // when the whole song is loud. Overall loudness still scales the ring.
  sorted.set(peaks);
  sorted.sort();
  const low = sorted[40],
    high = sorted[89],
    loudness = Math.min(1, high / 230),
    curve = Math.log1p(5);
  // Two layers spin slowly in opposite directions; they stop when motion is
  // off, since t stays 0. The back layer is a quarter turn out of step, a
  // half bar offset and fainter and shorter, so it reads as depth behind the
  // front one rather than a copy of it. The front layer's log curve lifts
  // quiet bands quickly and eases off near the top; the back layer's 2^n
  // curve (shifted so 0 maps to 0 and 1 to 1) rises gently, then steepens
  // toward the peaks.
  const logCurve = (level) => Math.log1p(5 * level) / curve,
    powerCurve = (level) => 2 ** level - 1;
  for (const [spin, shift, scale, alpha, shape] of [
    [-0.35, bars / 4, 0.75, 0.55, powerCurve],
    [0.35, 0, 1, 1, logCurve],
  ]) {
    ring.save();
    ring.globalAlpha = alpha;
    ring.rotate(t * spin + (shift ? angle / 2 : 0));
    for (let i = 0; i < bars; i++) {
      const k = (i + shift) % bars;
      const band = k < bars / 2 ? k : bars - 1 - k;
      const level = Math.max(0, (peaks[band] - low) / (high - low + 1));
      const value = shape(level) * loudness;
      if (value > 0.02) ring.fillRect(-4.5, 305, 9, (6 + value * 90) * scale);
      ring.rotate(angle);
    }
    ring.restore();
  }
  ring.restore();
}
requestAnimationFrame(frame);
initAmbience(settings);
initMenu(settings);
initCursorTrail(settings);
installMenuSounds();
