import "./mods.css";
import { adjustedStats } from "./chart.js";
import { uiCue } from "../audio/sounds.js";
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
  RotateCcw,
  ChevronLeft,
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
// Phones lay the bottom bar out around the list (Mods sits by the search),
// so there the panel covers the bar and brings its own Back and Reset.
const phone = matchMedia(
  "(orientation: portrait) and (max-width: 760px), (orientation: landscape) and (max-height: 560px)",
);
// Random gives its place to Reset, Autoplay and the disc to the readouts.
const makingWay = "#random, #watch-chart, #music-disc";
const snappy = "cubic-bezier(0.22, 0.78, 0.21, 1)";

// `bar` is the page's bottom bar (.actions). Its #back and #mods close the
// panel, and Reset and the stats join it, so the panel draws no copies.
export function openMods(initial, callback, metadata = {}, motion = true, bar) {
  if (document.querySelector("#mod-picker, #freedom[open]")) return;
  const dialog = document.createElement("dialog");
  dialog.id = "mod-picker";
  dialog.setAttribute("aria-label", "Select mods");
  dialog.innerHTML = `
    <div class="mod-heading"><div>Mod Select<p>Choose modifiers for your next play. Back or Escape applies your changes.</p></div><button aria-label="Close">×</button></div>
    <div class="mod-groups"></div>
    <div class="mod-actions">
      <button data-action="back"><span>Back</span></button>
      <button data-action="reset" class="mod-reset"><span>Reset mods</span></button>
      <div class="mod-stats"></div>
      <output class="mod-speed" aria-live="polite"><span></span></output>
    </div>`;
  const find = (selector) => dialog.querySelector(selector);
  const list = find(".mod-groups");
  const footer = find(".mod-actions");
  const reset = find(".mod-reset");
  const stats = find(".mod-stats");
  const output = find("output");
  const tab = bar.querySelector("#mods");
  const tabTitle = tab.title;
  const state = { ...defaults, ...initial };
  const buttons = new Map();
  find('[data-action="back"] span').prepend(createElement(ChevronLeft));
  reset.firstChild.prepend(createElement(RotateCcw));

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
    // The bar's Mods tab lights up live, as it does once mods are applied.
    tab.setAttribute(
      "aria-pressed",
      Object.keys(defaults).some((key) => state[key] !== defaults[key]),
    );
    output.firstChild.textContent =
      state.speed + "× speed" + (state.watch ? " · Autoplay" : "");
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
      button.innerHTML = `<span><b>${short}</b><span>${name}<em>${hint}</em></span></span>`;
      button.querySelector("b").prepend(createElement(icon));
      button.onclick = () => toggle(key);
      buttons.set(key, button);
      group.append(button);
    }
    list.append(group);
  }
  reset.onclick = () => {
    Object.assign(state, defaults);
    refresh();
  };

  // Beside the bar, Reset sits right of the real Mods tab and the stats at
  // the bar's end; on a phone the panel covers the bar and keeps them in its
  // own footer. Moving a focused button blurs it, so move only on a change.
  let docked;
  function dock(animate) {
    if (docked === !phone.matches) return;
    docked = !phone.matches;
    dialog.classList.toggle("docked", docked);
    bar.inert = !docked;
    if (docked)
      swapBar(
        [...bar.querySelectorAll(makingWay)],
        () => {
          bar.classList.add("mods-open");
          tab.after(reset);
          bar.append(stats, output);
        },
        [reset, stats, output],
        animate,
      );
    else {
      swapBar([], () => bar.classList.remove("mods-open"), [], false);
      footer.append(reset, stats, output);
    }
  }
  const redock = () => dock(false);

  // Swap bar buttons: what leaves is pinned where it stands, out of the
  // flow, and slips down as it fades, while what arrives takes its place at
  // once and rises in just after, each a beat behind the last. Resolves once
  // the bar has settled. #back and #mods never move.
  let settle = () => {};
  function swapBar(leaving, change, entering, animate) {
    // A new swap cuts the last one short: unpin and drop its fades first, so
    // nothing below measures a button mid-slide.
    settle();
    const calm =
      !animate ||
      document.body.classList.contains("motion-off") ||
      matchMedia("(prefers-reduced-motion: reduce)").matches;
    const shown = (element) => getComputedStyle(element).display !== "none";
    leaving = calm ? [] : leaving.filter(shown);
    // Measure every button before pinning any, as each pin shifts the rest.
    const spots = leaving.map((element) => [
      element,
      element.getAttribute("style"),
      {
        position: "absolute",
        left: element.offsetLeft + "px",
        top: element.offsetTop + "px",
        width: element.offsetWidth + "px",
        height: element.offsetHeight + "px",
        margin: "0",
        // Inline, so the bar's hiding rule waits until the fade is done.
        display: getComputedStyle(element).display,
        pointerEvents: "none",
      },
    ]);
    for (const [element, , pin] of spots) Object.assign(element.style, pin);
    change();
    if (calm) return Promise.resolve();
    // Slide in screen space, ahead of each button's own skew.
    const rest = (element) =>
      getComputedStyle(element).transform.replace("none", "");
    const low = (element) => "translateY(calc(100% + 3dvh + 16px)) " + rest(element);
    const running = [];
    leaving.forEach((element, index) =>
      running.push(
        element.animate(
          [
            { transform: rest(element) || "none" },
            { transform: low(element) },
          ],
          {
            duration: 220,
            delay: index * 40,
            easing: snappy,
            fill: "forwards",
          },
        ),
      ),
    );
    entering.filter(shown).forEach((element, index) =>
      running.push(
        element.animate(
          [
            { opacity: 0, transform: low(element) },
            { opacity: 1, transform: rest(element) || "none" },
          ],
          {
            duration: 300,
            delay: 70 + index * 40,
            easing: snappy,
            fill: "backwards",
          },
        ),
      ),
    );
    let settled = false;
    const unpin = () => {
      if (settled) return;
      settled = true;
      for (const [element, style] of spots) {
        if (style == null) element.removeAttribute("style");
        else element.setAttribute("style", style);
      }
      for (const animation of running) animation.cancel();
    };
    settle = unpin;
    return Promise.allSettled(
      running.map((animation) => animation.finished),
    ).then(unpin);
  }
  // The real Back and Mods close the panel instead of doing their own jobs.
  // Capturing on the bar runs before their handlers in main.js.
  function handoff(event) {
    if (!event.target.closest("#back, #mods")) return;
    event.stopPropagation();
    finish();
  }
  // Keys stay with the panel, so the list behind neither moves nor closes;
  // a key's default action (Tab, or Enter on a button) still happens.
  function guard(event) {
    event.stopPropagation();
    if (event.type === "keydown" && event.key === "Escape") {
      event.preventDefault();
      uiCue("back");
      finish();
    }
  }

  let closing = false;
  const animations = [];
  async function finish() {
    if (!dialog.open || closing) return;
    closing = true;
    // The bar swaps back alongside the panel's exit. Reset and the readouts
    // leave the page as soon as they have faded, before they could unpin.
    const settled = docked
      ? swapBar(
          [reset, stats, output],
          () => bar.classList.remove("mods-open"),
          [...bar.querySelectorAll(makingWay)],
          motion,
        ).then(() => {
          reset.remove();
          stats.remove();
          output.remove();
        })
      : null;
    if (animations.length) {
      dialog.inert = true;
      list.classList.add("slicing");
      for (const animation of animations) animation.reverse();
    }
    await Promise.allSettled([
      settled,
      ...animations.map((animation) => animation.finished),
    ]);
    // Wake the page first, so closing can hand focus back to the Mods tab.
    for (const element of dormant) element.inert = false;
    bar.inert = false;
    dialog.close();
    dialog.remove();
    reset.remove();
    stats.remove();
    output.remove();
    bar.classList.remove("mods-open");
    tab.removeAttribute("aria-expanded");
    tab.title = tabTitle;
    bar.removeEventListener("click", handoff, true);
    removeEventListener("keydown", guard, true);
    removeEventListener("keyup", guard, true);
    phone.removeEventListener("change", redock);
    if (document.activeElement === document.body)
      tab.focus({ preventScroll: true });
    callback({ ...state });
  }
  find('[data-action="back"]').onclick = finish;
  find(".mod-heading button").onclick = finish;
  // The panel now lives inside the selector (#library), whose own listeners
  // must not see its clicks.
  dialog.onclick = dialog.onwheel = (event) => event.stopPropagation();
  refresh();

  // Open beneath the bar (just before it, so the bar's raised tabs draw over
  // the panel). show() rather than showModal() keeps the bar usable, so make
  // everything else inert by hand, as showModal() would.
  bar.before(dialog);
  const dormant = [];
  for (let node = bar; node !== document.body; node = node.parentElement)
    for (const other of node.parentElement.children)
      if (other !== node && other !== dialog && !other.inert)
        dormant.push(other);
  for (const element of dormant) element.inert = true;
  tab.setAttribute("aria-expanded", "true");
  tab.title = "Close mods";
  dock(motion);
  phone.addEventListener("change", redock);
  bar.addEventListener("click", handoff, true);
  addEventListener("keydown", guard, true);
  addEventListener("keyup", guard, true);
  dialog.show();
  if (!motion || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  // Keep every column on the same timeline, including its stagger, so a
  // dismissal mid-entrance can retrace the exact distance already travelled.
  const stacked = matchMedia("(max-width: 600px)").matches;
  const columns = [...list.querySelectorAll(".mod-group")];
  const duration = 500;
  const stagger = 34;
  if (!docked) animations.push(
    footer.animate(
      [{ translate: "0 calc(100% + 2vh)" }, { translate: "0 0" }],
      { duration, easing: snappy },
    ),
  );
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
