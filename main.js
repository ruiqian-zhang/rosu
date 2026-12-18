import { showMusic } from "./music.js";
import { installMixer } from "./mixer.js";
import { installMenuSounds, menuSound } from "./sounds.js";
import { adjustedStats } from "./chart.js";
import "./controls.css";
import {
  openBeatmap,
  previewMap,
  difficulties,
  musicOnly,
  musicLabel,
  togglePreview,
} from "./freedom.js";
import "./motion.css";
import { initAmbience } from "./ambience.js";
import { initMenu } from "./menu.js";
import {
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
  Monitor,
  ChevronLeft,
  ArrowRightLeft,
  Shuffle,
  Heart,
  CircleDot,
  CircleEqual,
  CircleDashed,
  ChartNoAxesColumn,
} from "lucide";
import { pages } from "./pages";
import { projectData } from "./project-data.js";
import { projectImages } from "./project-images.js";
import { openProjectPanel } from "./project-panel.js";
import { renderDetails } from "./selector.js";
const $ = (s) => document.querySelector(s);
const icons = {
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
  Monitor,
  ChevronLeft,
  ArrowRightLeft,
  Shuffle,
  Heart,
  CircleDot,
  CircleEqual,
  CircleDashed,
  ChartNoAxesColumn,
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
  disableTouch: false,
  hour24: false,
  dim: 70,
  blur: 0,
  tips: true,
  snow: true,
  motion: !reducedMotion.matches,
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
  if (
    screen === "projects" &&
    document.body.classList.contains("expanded-player")
  )
    showMusic(false);
  document.body.classList.remove("expanded-player");
  aside.hidden = $("#shade").hidden = true;
  $("header [aria-expanded=true]")?.setAttribute("aria-expanded", "false");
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
  ["User Interface", "copy", [["tips", "Menu tips"]], "Main Menu"],
  [
    "Gameplay",
    "circle-dot",
    [
      ["dim", "Background dim"],
      ["blur", "Background blur"],
    ],
    "Background",
  ],
  [
    "Graphics",
    "monitor",
    [
      ["snow", "Snowfall"],
      ["motion", "Animation"],
    ],
  ],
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
const sliderText = (key, value) => value + (key === "sensitivity" ? "×" : "%");
function preferenceRow([key, label]) {
  const value = settings[key];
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
  const range =
    key === "sensitivity"
      ? 'min="0.1" max="6" step="0.1"'
      : 'min="0" max="100"';
  const control = toggle
    ? `<label>${label}<input data-setting="${key}" type="checkbox" ${value ? "checked" : ""}></label>`
    : `<label><span>${label}<span class="slider-value" aria-hidden="true">${sliderText(key, value)}</span></span>
       <input data-setting="${key}" type="range" ${range} value="${value}" aria-valuetext="${sliderText(key, value)}"></label>`;
  const resetLabel = `Reset ${label.toLowerCase()} to ${toggle ? (defaults[key] ? "on" : "off") : sliderText(key, defaults[key])}`;
  return `<div class="row preference-row ${toggle ? "toggle-row" : "slider-row"}">
    ${control}
    <button class="reset-setting" type="button" aria-label="${resetLabel}" title="${resetLabel}" ${value === defaults[key] ? "hidden" : ""}><i data-lucide="rotate-ccw"></i></button>
  </div>`;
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
 ${group === "General" ? '<button class="quick" data-page="player">Open YouTube playlist</button><button class="quick" data-page="about">View profile</button>' : ""}
 ${items.map(preferenceRow).join("")}
 ${
   group === "Input"
     ? `<button class="quick" id="configure">Configure…</button>
 <h5>Device · Touch</h5>${preferenceRow(["disableTouch", "Disable taps during gameplay"])}
 <h5>Device · Mouse</h5>${preferenceRow(["sensitivity", "Cursor sensitivity"])}${preferenceRow(["disableMouse", "Disable mouse buttons during gameplay"])}`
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
 <div id="gameplay"><h3>Gameplay</h3><h4>rui!</h4>
 ${Object.entries(bindingLabels).map(preferenceRow).join("")}
 <button class="quick" id="reset-keys">Reset all bindings in section</button>
 <div id="binding-status" role="status"></div>
 </div><p id="no-keys" hidden>No matching bindings</p></div></div>`;
}

function setupKeys() {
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

$("#collapse-music").onclick = () => {
  closePanel();
  document.body.classList.add("music-hidden");
  showMusic(false);
};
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
  if (
    (key === "settings" || key === "about") &&
    settings.motion &&
    !reducedMotion.matches
  ) {
    const start = key === "settings" ? "-100% 0" : "0 -100%";
    const timing = { duration: 240, easing: "ease-out", fill: "both" };
    panelSlide = aside.animate(
      { translate: [start, "0 0"], opacity: [0, 1] },
      timing,
    );
    backdropFade = $("#shade").animate({ opacity: [0, 1] }, timing);
  }
  $('header [data-page="' + key + '"]').setAttribute("aria-expanded", "true");
  for (const el of document.querySelectorAll("main,#library,footer"))
    el.inert = true;
  const content = $("#panel");
  if (key === "settings") {
    content.innerHTML = preferences();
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
            subsection,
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
      }
    };
    content.querySelectorAll("[data-group]").forEach(
      (b) =>
        (b.onclick = () => {
          $("#findPref").value = "";
          $("#findPref").dispatchEvent(new Event("input"));
          $("#" + b.dataset.group).scrollIntoView({
            block: "start",
            behavior: "smooth",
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
          <svg class="country-flag" viewBox="0 0 30 20" role="img" aria-label="China">
            <rect width="30" height="20" fill="#de2910"/>
            <g fill="#ffde00">
              <path id="flag-star" d="M0-1 .225-.309 .951-.309 .364.118 .588.809 0 .382 -.588.809 -.364.118 -.951-.309 -.225-.309Z" transform="translate(5 5) scale(3)"/>
              <use href="#flag-star" transform="translate(10 2) rotate(-121) scale(.33333) translate(-5 -5)"/>
              <use href="#flag-star" transform="translate(12 4) rotate(-98) scale(.33333) translate(-5 -5)"/>
              <use href="#flag-star" transform="translate(12 7) rotate(-74) scale(.33333) translate(-5 -5)"/>
              <use href="#flag-star" transform="translate(10 9) rotate(-51) scale(.33333) translate(-5 -5)"/>
            </g>
          </svg>
          ${pages.about[0]}
        </span>
          <span class="profile-rank">Global Ranking<b>#139,592</b></span>
        </span>
      </a>${pages.about[1]}`;
    const card = content.querySelector(".profile-card");
    refreshRanks(card);
    rankTimer = setInterval(() => refreshRanks(card), 300000);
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
  if (key === "player") {
    previewMap(false);
    document.body.classList.add("expanded-player");
    document.body.classList.remove("music-hidden");
    $("footer").inert = false;
    showMusic(true, true);
    content.innerHTML = "<h2>吉 · YouTube</h2>";
  }
  drawIcons();
  aside.scrollTop = 0;
  $("#dismiss").focus({ preventScroll: true });
}
function openPage(key) {
  if (["settings", "about", "alerts", "player"].includes(key))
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
  const value = defaults[control.dataset.setting];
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
aside.oninput = ({ target: t }) => {
  const key = t.dataset.setting;
  if (!key) return;
  settings[key] = t.type === "checkbox" ? t.checked : +t.value;
  t.closest(".preference-row").querySelector(".reset-setting").hidden =
    settings[key] === defaults[key];
  if (t.type === "range") {
    const label = sliderText(key, t.value);
    t.closest("label").querySelector(".slider-value").textContent = label;
    t.setAttribute("aria-valuetext", label);
  }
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
    else if (i === beatmapIndex) showProject();
  }
  if (el?.id === "print") window.print();
  if (el?.id === "close" || e.target === modal) modal.close();
});

const projects = Object.entries(projectData).map(([key, data]) => ({
  ...data, key, image: projectImages[key],
}));
const beatmapIndex = projects.length;
const legacyOrder = ["Wheel-legged biped", "ECG heart monitor", "12-key smart locker",
  "Microcontroller development board", "FREEDOM DiVE↓"];
const favorites = new Set(
  JSON.parse(localStorage.getItem("projectFavorites") || "[]")
    .map((id) => typeof id === "number" ? legacyOrder[id] : id),
);
let project = 0;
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
// Base star ratings calculated from set 1074758 with rosu-pp-js 4.0.1.
const stars = [5.33, 6.5, 7.36, 7.97];
projects.push({
  key: "FREEDOM DiVE↓",
  title: "FREEDOM DiVE↓",
  category: "Rhythm game",
  tag: "January 2021 · xi",
  summary: "Play FrenZ396’s four difficulties or watch the chart in autoplay.",
  facts: [["Artist", "xi"], ["Mapper", "FrenZ396"], ["BPM", "222.22"], ["Maps", "4"]],
});
for (const name of new Set(projects.map((p) => p.category)))
  $("#group").add(new Option(name, name));
function updateProject() {
  const matches = visibleProjects();
  const empty = !matches.length;
  $("#library").classList.toggle("empty", empty);
  for (const b of ["#open-project", "#favorite", "#random", "#music-disc"])
    $(b).disabled = empty;
  $("#matches").textContent =
    matches.length + (matches.length === 1 ? " match" : " matches");
  if (!empty && !matches.includes(project)) project = matches[0];
  const { title: name, tag, category, facts } = projects[project];
  $("#title").textContent = empty ? "No matching projects" : name;
  $("#category").textContent = empty ? "PROJECT SELECT" : category;
  $("#byline").textContent = empty ? "" : project === beatmapIndex ? "xi" : "Ruiqian Zhang";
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
  const playable = !empty && project === beatmapIndex;
  if (!empty) renderDetails(projects[project], playable ? difficulties[selectedMap] : null, mods.speed);
  $("#mods").hidden = playable && musicOnly.matches;
  $("#watch-chart").hidden = !playable || musicOnly.matches || mods.watch;
  $("#library").classList.toggle("map-selected", playable);
  $("#mods").title = playable
    ? "Beatmap mods and autoplay"
    : "Toggle favorites only";
  previewMap(playable && screen === "projects");
  if (playable) {
    const [label, , , ar, circles, sliders, od, hp, color] =
      difficulties[selectedMap];
    $("#library").style.setProperty("--map-color", color);
    $("#matches").textContent =
      matches.length === 1 ? "4 difficulties" : $("#matches").textContent;
    $("#stats").innerHTML =
      '<div class="map-name"><strong>★ ' +
      stars[selectedMap].toFixed(2) +
      "</strong><b>" +
      label +
      "</b> mapped by FrenZ396 " +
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
            2,
            ...adjustedStats(4, ar, od, hp, mods).map((n) => +n.toFixed(1)),
          ][i] +
          "</b></span>",
      )
      .join("");
    chartRows.forEach((row, i) =>
      row.setAttribute("aria-pressed", i === selectedMap),
    );
    refreshGrades();
  }
  $("#open-project").textContent = playable
    ? (mods.watch ? "Watch " : "Play ") + difficulties[selectedMap][0]
    : "View project";
  $("#music-disc").setAttribute(
    "aria-label",
    playable ? (mods.watch ? "Watch selected difficulty" : "Play selected difficulty") : "Open selected project",
  );
  $("#favorite").setAttribute("aria-pressed", favorites.has(projects[project].key));
  $("#favorite").title = favorites.has(projects[project].key)
    ? "Remove from favorites"
    : "Favorite this " + (playable ? "beatmap" : "project");
  syncPreviewControl();
  listProjects(matches);
}
function syncPreviewControl() {
  if (!musicOnly.matches || !$("#library").classList.contains("map-selected"))
    return;
  $("#open-project").textContent = musicLabel();
  $("#music-disc").setAttribute("aria-label", musicLabel());
}
$("#freedom").addEventListener("previewchange", syncPreviewControl);
musicOnly.addEventListener("change", () => {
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
        [projects[i].key, projects[i].category, projects[i].title, projects[i].tag, projects[i].summary, ...(projects[i].tools ?? []), ...projects[i].facts.flat()]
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

function selectMap(index) {
  if (index === selectedMap) return showProject();
  selectedMap = index;
  selectProject(beatmapIndex);
  chartRows[index].focus({ preventScroll: true });
}
$("#freedom").addEventListener("chartchange", (e) => {
  if (project === beatmapIndex && screen === "projects") {
    selectedMap = e.detail;
    updateProject();
  }
});
function refreshGrades() {
  chartRows.forEach((row, i) => {
    const badge = row.querySelector(".chart-grade");
    const id = difficulties[i][1];
    let grade;
    try {
      grade = JSON.parse(localStorage.getItem("rui.results." + id))?.[0]?.grade;
    } catch {
      // Old or invalid records may not have a grade.
    }
    badge.hidden = !["SS", "S", "A", "B", "C", "D"].includes(grade);
    badge.textContent = badge.hidden ? "" : grade;
    badge.dataset.grade = badge.textContent;
    row.classList.toggle("graded", !badge.hidden);
  });
}
const chartRows = difficulties.map(([label, , , , , , , , color], index) => {
  const row = document.createElement("button");
  row.style.setProperty("--accent", color);
  if (stars[index] >= 6.5) row.style.setProperty("--badge-ink", "#ffdf62");
  const strip = Array.from({ length: 10 }, (_, slot) => {
    const fraction = Math.min(1, Math.max(0, stars[index] - slot));
    return '<i style="--fill:' + fraction.toFixed(2) + '"></i>';
  }).join("");
  row.innerHTML =
    '<em class="chart-grade" hidden></em><span><b>' +
    label +
    "</b> mapped by FrenZ396</span><small><strong>★ " +
    stars[index].toFixed(2) +
    '</strong><span aria-hidden="true">' +
    strip +
    "</span></small>";
  row.onclick = () => selectMap(index);
  return row;
});
const rows = projects.map(({ title, tag, image }, i) => {
  const button = document.createElement("button");
  button.dataset.project = i;
  if (image) button.style.setProperty("--project-image", 'url("' + image + '")');
  const entry = document.createElement("div");
  button.innerHTML =
    '<span class="tab">›</span><span class="row-art"><b>' +
    title +
    "</b><span>" +
    projects[i].category +
    "</span><small>" +
    tag.split(" · ")[0] +
    "</small></span>";
  if (i === beatmapIndex) {
    const charts = document.createElement("div");
    entry.className = "beatmap-entry";
    button.querySelector(".row-art span").textContent = "xi";
    button.querySelector(".row-art small").innerHTML =
      '<strong>RANKED</strong><i class="mode-dot" aria-hidden="true"></i>' +
      difficulties.map(([label, , , , , , , , color]) =>
        '<i class="difficulty-dot" style="background:' + color + '" title="' + label + '"></i>'
      ).join("");
    charts.className = "chart-list";
    charts.append(...chartRows);
    entry.append(button, charts);
    return entry;
  }
  entry.className = "project-entry";
  entry.style.setProperty("--hue", [250, 186, 332, 84, 320][i % 5]);
  const child = document.createElement("button");
  child.className = "project-child";
  child.setAttribute("aria-haspopup", "dialog");
  child.setAttribute("aria-label", "View project " + title);
  child.innerHTML = tag.split(" · ")[1] + "<b>View project ›</b>";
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
  updateProject();
  $("#search").focus();
};
const list = $("#projects");
const stack = document.createElement("div");
stack.className = "project-stack";
let cards = [];
function anchor() {
  return list.clientHeight / 2;
}
function positionCards() {
  const height = list.clientHeight;
  if (!height || !cards.length) return;
  const center = list.scrollTop + height / 2;
  const arc = (y) => Math.min(12, 36 * ((y - center) / height) ** 2);
  const banner = cards[0].row.querySelector(".row-art").offsetHeight;
  for (const card of cards) {
    card.top = card.row.offsetTop;
    card.extra = card.row.lastElementChild.offsetHeight;
  }
  for (const { row, top, extra } of cards) {
    const offset = arc(top + banner / 2);
    row.style.setProperty("--curve", offset + "%");
    if (row === rows[beatmapIndex] && extra)
      chartRows.forEach((el, i) =>
        el.style.setProperty(
          "--bend",
          arc(top + banner + ((i + 0.5) * extra) / chartRows.length) + "%",
        ),
      );
    if (extra)
      row.style.setProperty(
        "--child-curve",
        arc(top + banner + extra / 2) - offset + "%",
      );
  }
}
list.addEventListener("scroll", positionCards);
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
    if (event.ctrlKey || !event.deltaY || !cards.length) return;
    stopSelection();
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
function measureList() {
  stopSelection();
  stopGlide();
  if (!list.clientHeight || !cards.length) return;
  // Let either endpoint reach the same anchor as a selected project.
  const active = rows[project];
  const center = anchor();
  const focusPoint = (row) =>
    row === active && row === rows[beatmapIndex]
      ? row.offsetHeight -
        5 -
        row.lastElementChild.offsetHeight *
          (1 - (selectedMap + 0.5) / chartRows.length)
      : row === active
        ? row.offsetHeight - 5 - row.lastElementChild.offsetHeight / 2
        : row.offsetHeight / 2;
  const first = stack.firstElementChild,
    last = stack.lastElementChild;
  stack.style.paddingTop = Math.max(0, center - focusPoint(first)) + "px";
  stack.style.paddingBottom =
    Math.max(0, center - last.offsetHeight + focusPoint(last)) + "px";
  list.scrollTop = active.offsetTop + focusPoint(active) - center;
  positionCards();
}
new ResizeObserver(measureList).observe(list);
function listProjects(ids) {
  stopSelection();
  stopGlide();
  $("#mods").setAttribute(
    "aria-pressed",
    project === beatmapIndex
      ? !!activeMods()
      : $("#sort").value === "Favorites",
  );
  cards = ids.map((i) => {
    const row = rows[i];
    row.setAttribute("aria-current", i === project);
    row.classList.toggle("saved", favorites.has(projects[i].key));
    row.lastElementChild.inert = i !== project;
    row.firstElementChild.tabIndex = i === project ? 0 : -1;
    row.firstElementChild.setAttribute("aria-expanded", i === project);
    return { row, top: 0 };
  });
  stack.replaceChildren(...cards.map((card) => card.row));
  list.replaceChildren(ids.length ? stack : reset);
  measureList();
}
$("#group").onchange = $("#search").oninput = updateProject;
$("#sort").onchange = updateProject;
let priorSort = "Collection";
$("#mods").onclick = () => {
  if (project === beatmapIndex && visibleProjects().length) {
    const [, , , ar, , , od, hp] = difficulties[selectedMap];
    return import("./mods.js").then(({ openMods }) =>
      openMods(
        mods,
        (next) => {
          mods = next;
          updateProject();
        },
        { cs: 4, ar, od, hp, stars: stars[selectedMap], bpm: 222.22 },
        settings.motion,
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
$("#open-project").onclick = $("#music-disc").onclick = showProject;
$("#watch-chart").onclick = () => {
  if (project !== beatmapIndex || musicOnly.matches) return;
  openBeatmap(settings, selectedMap, { ...mods, watch: true }, stars[selectedMap]);
};
function showProject() {
  if (!visibleProjects().includes(project)) return;
  if (project === beatmapIndex && musicOnly.matches)
    return togglePreview();
  if (project === beatmapIndex)
    return openBeatmap(settings, selectedMap, mods, stars[selectedMap]);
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
let selectionFrame = 0;
let selectionTarget;
function stopSelection() {
  if (!selectionFrame) return;
  cancelAnimationFrame(selectionFrame);
  selectionFrame = 0;
  for (const { row } of cards)
    row.lastElementChild.style.removeProperty("height");
  stack.style.paddingTop = selectionTarget.top + "px";
  stack.style.paddingBottom = selectionTarget.bottom + "px";
  positionCards();
}
function selectionLayout() {
  return {
    scroll: list.scrollTop,
    top: parseFloat(stack.style.paddingTop),
    bottom: parseFloat(stack.style.paddingBottom),
    heights: cards.map(({ row }) => row.lastElementChild.offsetHeight),
  };
}
function selectProject(i) {
  const focusCard = document.activeElement?.dataset.project != null;
  const from = selectionLayout();
  project = i;
  updateProject();

  const row = rows[i];
  if (focusCard)
    (i === beatmapIndex ? chartRows[selectedMap] : row.firstElementChild).focus({
      preventScroll: true,
    });
  if (
    !settings.motion ||
    reducedMotion.matches ||
    (cards.length < 2 && i !== beatmapIndex)
  )
    return;
  const to = selectionLayout();
  selectionTarget = to;
  const start = performance.now();
  function tick(now) {
    const t = Math.max(0, Math.min(1, (now - start) / 360));
    const mix = (a, b) => a + (b - a) * (1 - (1 - t) ** 3);
    stack.style.paddingTop = mix(from.top, to.top) + "px";
    stack.style.paddingBottom = mix(from.bottom, to.bottom) + "px";
    cards.forEach(({ row }, idx) => {
      row.lastElementChild.style.height =
        mix(from.heights[idx], to.heights[idx]) + "px";
    });
    list.scrollTop = mix(from.scroll, to.scroll);
    positionCards();
    if (t < 1) selectionFrame = requestAnimationFrame(tick);
    else stopSelection();
  }
  tick(start);
}
$("#random").onclick = () => {
  const others = visibleProjects().filter((i) => i !== project);
  selectProject(
    others[Math.floor(Math.random() * others.length)] ?? visibleProjects()[0],
  );
};
let screen;
installMixer(
  () =>
    $("#freedom[open]") ||
    (screen !== "projects" && aside.hidden && !modal.open),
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
  move($(".actions"), "translateY(110%)");
  document.querySelectorAll(".action-tab").forEach((button, i) => {
    move(
      button,
      "translateY(" + (25 + i * 25) + "%) skew(var(--slant))",
      "skew(var(--slant))",
    );
  });
  move($("#music-disc"), "scale(.25)");
  const center = list.scrollTop + anchor();
  for (const { row, top } of cards) {
    const distance = top - center;
    if (Math.abs(distance) > list.clientHeight) continue;
    const fold = -(list.clientHeight * 0.39 + distance * 0.68);
    move(row, "translateY(" + fold + "px) scaleY(.44)");
    if (row.getAttribute("aria-current") === "true")
      move(row.lastElementChild, "translateY(-95%)");
  }
}
function slideBack(library) {
  const timing = {
    duration: 440,
    easing: "cubic-bezier(.32, 0, .16, 1)",
  };
  const outgoing = library.animate(
    { transform: ["translateX(0)", "translateX(100vw)"], opacity: [1, 0] },
    { ...timing, fill: "forwards" },
  );
  returnAnimations = [
    outgoing,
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
  "Choose Play or tap the rui! circle to explore my projects.",
  "Select a project, then open the highlighted row beneath it for details.",
  "Tap the heart on a project to save it, then use Mods to see your favorites.",
  "Open Browse to find my résumé, blog, and contact details.",
];
let tipIndex = 0;
function screenTo(next) {
  if (next === "menu" && screen !== next)
    $("#menu-tip span").textContent = menuTips[tipIndex++ % menuTips.length];
  stopSelection();
  const leavingMenu = screen === "menu" && next === "projects";
  const startMusic = screen === "intro" && next === "menu";
  const animate = settings.motion && !reducedMotion.matches;
  for (const animation of entryAnimations) animation.cancel();
  entryAnimations = [];
  for (const animation of returnAnimations) animation.cancel();
  returnAnimations = [];
  const returning = screen === "projects" && next === "menu" && animate;
  screen = next;
  if (next !== "projects") previewMap(false);
  hidePanel();
  const intro = next === "intro",
    projects = next === "projects";
  document.body.classList.toggle("collapsed", intro);
  document.body.classList.toggle("selecting", projects);
  document.body.classList.toggle("departing", leavingMenu && animate);
  if (startMusic && animate) {
    $("#disc").animate(
      [{ filter: "brightness(1.46)" }, { filter: "brightness(1)" }],
      { duration: 270, easing: "ease-out" },
    );
  }
  $("header").inert = intro;
  $("footer").inert = intro || projects;
  $("nav").inert = intro;
  $("main").inert = projects;
  const library = $("#library");
  library.hidden = !projects && !returning;
  showMusic(
    next === "menu" && !document.body.classList.contains("music-hidden"),
    startMusic,
  );
  if (returning) slideBack(library);
  $("#disc").setAttribute("aria-expanded", !intro);
  $("#disc").setAttribute(
    "aria-label",
    intro ? "Open main menu" : "Open project selection",
  );
  if (projects) {
    updateProject();
    if (leavingMenu && animate) enterProjects();
    (visibleProjects().length ? $("#open-project") : $("#search")).focus({
      preventScroll: true,
    });
  } else if (!intro) $("#disc").focus({ preventScroll: true });
}
screenTo("intro");
$("#disc").onclick = () => screenTo(screen === "intro" ? "menu" : "projects");
$("#home").onclick = () => screenTo(screen === "projects" ? "menu" : "intro");
$("#back").onclick = () => screenTo("menu");
document.onkeydown = (e) => {
  if (modal.open || document.querySelector("#freedom[open]") || e.repeat)
    return;
  if (!aside.hidden) {
    if (e.key === "Escape") {
      menuSound(0.81);
      if ($("#keys:not([hidden])")) $("#key-back").click();
      else closePanel();
    }
    return;
  }
  if (e.key === "Escape") {
    if (screen !== "intro") menuSound(0.81);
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
    menuSound();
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
    menuSound(1.25, 0.2);
    const ids = visibleProjects();
    const diff = selectedMap + (e.key === "ArrowDown" ? 1 : -1);
    if (project === beatmapIndex && ids.length && difficulties[diff])
      return selectMap(diff);
    const next = ids.indexOf(project) + (e.key === "ArrowDown" ? 1 : -1);
    if (ids[next] !== undefined) selectProject(ids[next]);
  }
  if (e.code === "Space" && document.activeElement === document.body) {
    e.preventDefault();
    menuSound();
    if (screen === "intro") screenTo("menu");
    else panel("player");
  }
};
let mode = 0;
["circle-dot", "circle-equal", "circle-dashed", "chart-no-axes-column"].forEach(
  (name, i) => {
    const b = document.createElement("button");
    b.title = ["Pulse", "Waves", "Orbit", "Equalizer"][i] + " visualizer";
    b.innerHTML = '<i data-lucide="' + name + '"></i>';
    b.onclick = () => {
      mode = i;
      $("#modes .active")?.classList.remove("active");
      b.classList.add("active");
    };
    $("#modes").append(b);
    if (!i) b.click();
  },
);
function clock() {
  $("time").textContent = new Date().toLocaleTimeString("en-US", {
    hour12: !settings.hour24,
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  });
}
clock();
setInterval(clock, 1000);
apply();
drawIcons();
const snow = $("#snow").getContext("2d"),
  menuRing = $("#spectrum").getContext("2d"),
  projectRing = $("#project-spectrum").getContext("2d");
$("#music-disc .face").prepend($("#disc .triangles").cloneNode(true));
const flakes = Array.from({ length: 110 }, () => [
  Math.random(),
  Math.random(),
  Math.random() * 2.5 + 0.6,
]);
const bars = Array.from({ length: 180 }, () => Math.random());
let last = -100;
function frame(ms) {
  requestAnimationFrame(frame);
  if (ms - last < 32) return;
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
  ring.clearRect(0, 0, 900, 900);
  ring.save();
  ring.translate(450, 450);
  ring.fillStyle = screen === "intro" ? "#fff3e66e" : "#ffffff49";
  const beat = Math.exp(-8 * ((t / 0.54) % 1));
  const angle = (2 * Math.PI) / bars.length;
  for (let i = 0; i < bars.length; i++) {
    const a = angle * i;
    let envelope;
    switch (mode) {
      case 1:
        envelope = Math.sin(a * 6 + t * 2) ** 2;
        break;
      case 2:
        envelope = Math.cos(a * 2 - t) ** 16;
        break;
      case 3:
        envelope = Math.abs(Math.sin(a * 20 + t * 4));
        break;
      default:
        envelope = Math.sin(a * 3 + t * 1.2 + Math.sin(a * 5)) ** 6;
    }
    const signal = 0.55 + 0.45 * Math.sin(i * 1.3 + t * 8 + bars[i] * 7);
    const height =
      14 +
      (18 + 74 * envelope + 22 * beat) *
        (0.24 + 0.76 * bars[i]) *
        (0.35 + 0.65 * signal);
    ring.fillRect(-4.5, 305, 9, height);
    ring.rotate(angle);
  }
  ring.restore();
}
requestAnimationFrame(frame);
initAmbience(settings);
initMenu(settings);
installMenuSounds();
