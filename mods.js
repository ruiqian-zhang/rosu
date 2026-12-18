import "./mods.css";
import { adjustedStats } from "./chart.js";
import {
  createElement,
  ShieldCheck,
  Feather,
  Turtle,
  Music2,
  Zap,
  Moon,
  Star,
  EyeOff,
  Bot,
  FlipHorizontal2,
  Search,
  RotateCcw,
  ChevronLeft,
  Save,
} from "lucide";

const defaults = {
  nf: false,
  speed: 1,
  hidden: false,
  watch: false,
  easy: false,
  hard: false,
  pitch: false,
  mirror: false,
};
const groups = [
  [
    "Difficulty Reduction",
    "#b8ef65",
    [
      ["easy", "Easy", "EZ", Feather, "Lower the difficulty"],
      ["nf", "No Fail", "NF", ShieldCheck, "Keep playing at zero HP"],
      ["ht", "Half Time", "HT", Turtle, "0.75× speed"],
      ["dc", "Daycore", "DC", Moon, "0.75× speed · Lower pitch"],
    ],
  ],
  [
    "Difficulty Increase",
    "#ff839d",
    [
      ["hard", "Hard Rock", "HR", Star, "Raise the difficulty"],
      ["dt", "Double Time", "DT", Zap, "1.5× speed"],
      ["nc", "Nightcore", "NC", Music2, "1.5× speed · Higher pitch"],
      ["hidden", "Hidden", "HD", EyeOff, "Notes fade before you hit them"],
    ],
  ],
  [
    "Automation",
    "#7ad9ff",
    [["watch", "Autoplay", "AT", Bot, "Watch a perfect run"]],
  ],
  [
    "Conversion",
    "#b99aff",
    [["mirror", "Mirror", "MR", FlipHorizontal2, "Reflect the playfield"]],
  ],
];
const rates = { ht: 0.75, dc: 0.75, dt: 1.5, nc: 1.5 };
const presetKey = "rui.mods.preset";

export function openMods(initial, callback, metadata = {}, motion = true) {
  if (document.querySelector("#mod-picker, #freedom[open]")) return;
  const dialog = document.createElement("dialog");
  dialog.id = "mod-picker";
  dialog.setAttribute("aria-label", "Select mods");
  dialog.innerHTML = `
    <div class="mod-heading"><div>Mod Select<p>Choose modifiers for your next play. Back or Escape applies your changes.</p></div><button aria-label="Close">×</button></div>
    <div class="mod-toolbar">
      <label><input type="search" placeholder="Search..." aria-label="Search mods"></label>
    </div>
    <div class="mod-groups"><p hidden>No matching mods</p>
      <div class="mod-group mod-presets" style="--accent:#ffda68"><h2>Personal Presets</h2>
        <button data-action="save">Save preset</button>
        <button data-action="load">Load preset</button>
      </div>
    </div>
    <div class="mod-actions">
      <button data-action="back"><span>Back</span></button>
      <button data-action="reset"><span>Reset mods</span></button>
      <div class="mod-stats"></div>
      <output aria-live="polite"></output>
    </div>`;
  const find = (selector) => dialog.querySelector(selector);
  const list = find(".mod-groups");
  const output = find("output");
  const search = find("input");
  const state = { ...defaults, ...initial };
  const buttons = new Map();
  const load = find('[data-action="load"]');
  load.disabled = !localStorage.getItem(presetKey);
  find("label").prepend(createElement(Search));
  find('[data-action="save"]').prepend(createElement(Save));
  find('[data-action="back"] span').prepend(createElement(ChevronLeft));
  find('[data-action="reset"] span').prepend(createElement(RotateCcw));

  function selected(key) {
    if (rates[key])
      return (
        state.speed === rates[key] &&
        state.pitch === (key === "nc" || key === "dc")
      );
    return state[key];
  }
  function refresh() {
    for (const [key, button] of buttons)
      button.setAttribute("aria-pressed", selected(key));
    output.textContent =
      state.speed + "× speed" + (state.watch ? " · Autoplay" : "");
    const stats = find(".mod-stats");
    const [cs, ar, od, hp] = adjustedStats(
      metadata.cs,
      metadata.ar,
      metadata.od,
      metadata.hp,
      state,
    );
    const display = { ...metadata, cs, ar, od, hp };
    stats.replaceChildren();
    for (const [key, label] of [
      ["stars", "★"],
      ["bpm", "BPM"],
      ["cs", "CS"],
      ["ar", "AR"],
      ["od", "OD"],
      ["hp", "HP"],
    ]) {
      if (metadata[key] == null) continue;
      const item = document.createElement("span");
      item.textContent =
        key === "bpm"
          ? Math.round(metadata.bpm * state.speed) + " BPM"
          : label +
            " " +
            (key === "stars"
              ? metadata.stars.toFixed(2)
              : display[key].toFixed(1));
      stats.append(item);
    }
  }
  function toggle(key) {
    if (rates[key]) {
      state.speed = selected(key) ? 1 : rates[key];
      state.pitch = state.speed !== 1 && (key === "nc" || key === "dc");
    } else {
      state[key] = !state[key];
      if (key === "easy") state.hard = false;
      if (key === "hard") state.easy = false;
    }
    refresh();
  }
  for (const [title, color, mods] of groups) {
    const group = document.createElement("div");
    group.className = "mod-group";
    group.style.setProperty("--accent", color);
    group.innerHTML = `<h2>${title}</h2>`;
    for (const [key, name, short, icon, hint] of mods) {
      const button = document.createElement("button");
      button.title = hint;
      button.dataset.mod = key;
      button.dataset.search = [name, short, title, hint]
        .join(" ")
        .toLowerCase();
      button.innerHTML = `<span><b>${short}</b><span>${name}<em>${hint}</em></span></span>`;
      button.querySelector("b").prepend(createElement(icon));
      button.onclick = () => toggle(key);
      buttons.set(key, button);
      group.append(button);
    }
    list.append(group);
  }
  function filter() {
    const text = search.value.trim().toLowerCase();
    for (const preset of list.querySelectorAll(".mod-presets button"))
      preset.hidden = !!text;
    for (const button of buttons.values())
      button.hidden = !button.dataset.search.includes(text);
    for (const group of list.querySelectorAll(".mod-group"))
      group.hidden = !group.querySelector("button:not([hidden])");
    find("p").hidden = !!list.querySelector("button:not([hidden])");
  }
  function restore(values) {
    Object.assign(state, defaults, values);
    search.value = "";
    filter();
    refresh();
  }
  search.oninput = filter;
  find('[data-action="reset"]').onclick = () => restore(defaults);
  find('[data-action="save"]').onclick = () => {
    localStorage.setItem(presetKey, JSON.stringify(state));
    load.disabled = false;
    output.textContent = "Preset saved";
  };
  load.onclick = () => restore(JSON.parse(localStorage.getItem(presetKey)));
  let closing = false;
  const animations = [];
  async function finish() {
    if (!dialog.open || closing) return;
    closing = true;
    if (animations.length) {
      dialog.inert = true;
      list.classList.add("slicing");
      for (const animation of animations) animation.reverse();
      await Promise.allSettled(
        animations.map((animation) => animation.finished),
      );
    }
    dialog.close();
    dialog.remove();
    callback({ ...state });
  }
  find('[data-action="back"]').onclick = finish;
  find(".mod-heading button").onclick = finish;
  dialog.oncancel = (event) => {
    event.preventDefault();
    finish();
  };
  dialog.onkeydown = (event) => {
    event.stopPropagation();
    if (event.key === "Escape") {
      event.preventDefault();
      finish();
    }
  };
  dialog.onkeyup =
    dialog.onclick =
    dialog.onwheel =
      (event) => event.stopPropagation();
  refresh();
  document.body.append(dialog);
  dialog.showModal();
  if (!motion || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  // Keep every column on the same timeline, including its stagger, so a
  // dismissal mid-entrance can retrace the exact distance already travelled.
  const stacked = matchMedia("(max-width: 600px)").matches;
  const columns = [...list.querySelectorAll(".mod-group")];
  const duration = 500;
  const stagger = 34;
  list.classList.add("slicing");
  columns.forEach((column, index) => {
    const offset = (index * stagger) / duration;
    const travel = stacked ? "12vh" : index % 2 ? "78vh" : "-78vh";
    const angle = getComputedStyle(column).transform;
    const start = {
      transform: angle + " translateY(" + travel + ")",
      opacity: 0,
    };
    animations.push(
      column.animate(
        [
          { ...start, offset: 0 },
          { ...start, offset, easing: "cubic-bezier(.18,.78,.22,1)" },
          {
            transform: angle,
            opacity: 1,
            offset: 1 - ((columns.length - 1 - index) * stagger) / duration,
          },
          { transform: angle, opacity: 1, offset: 1 },
        ],
        { duration },
      ),
    );
  });
  const fade = dialog.animate(
    [{ opacity: 0 }, { opacity: 1, offset: 0.48 }, { opacity: 1 }],
    { duration },
  );
  animations.push(fade);
  fade.onfinish = () => {
    if (!closing) list.classList.remove("slicing");
  };
}
