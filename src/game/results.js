import { gradeFor, medalFor } from "./grades.js";
import { performance } from "./pp.js";
import "./results.css";
import {
  createElement,
  ChevronLeft,
  ChartColumn,
  Trophy,
  Film,
  RotateCw,
} from "lucide";

const fmt = (n) => n.toLocaleString("en-US");
// As osu!lazer writes it: 12/16/2026 6:46 PM.
function date(t) {
  const d = new Date(t);
  const hour = d.getHours() % 12 || 12;
  const minute = String(d.getMinutes()).padStart(2, "0");
  return `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()} ${hour}:${minute} ${d.getHours() < 12 ? "AM" : "PM"}`;
}

// osu!lazer's star rating colours (OsuColour.STAR_DIFFICULTY_SPECTRUM and
// ForStarDifficultyText): a linear gradient sampled at the rating rounded
// to two decimals; the text turns light once the badge gets too dark.
const spectrum = [
  [0.1, "#aaaaaa"], [0.1, "#4290fb"], [1.25, "#4fc0ff"], [2, "#4fffd5"],
  [2.5, "#7cff4f"], [3.3, "#f6f05c"], [4.2, "#ff8068"], [4.9, "#ff4e6f"],
  [5.8, "#c645b8"], [6.7, "#6563de"], [7.7, "#18158e"], [9, "#000000"],
];
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export function starColour(stars) {
  const value = Math.round(stars * 100) / 100;
  if (value < spectrum[0][0]) return spectrum[0][1];
  for (let i = 1; i < spectrum.length; i++) {
    const [to, end] = spectrum[i];
    if (value > to) continue;
    const [from, start] = spectrum[i - 1];
    const t = to === from ? 1 : (value - from) / (to - from);
    const [a, b] = [rgb(start), rgb(end)];
    return "#" + a.map((c, j) => Math.round(c + (b[j] - c) * t).toString(16).padStart(2, "0")).join("");
  }
  return "#000000";
}
const starText = (stars) => (stars < 6.5 ? "#000000bf" : stars < 9 ? "#ffd966" : "#f6f05c");

// The grade ring, after osu!lazer's AccuracyCircle and GradedCircles.
// Outside, one blue arc from 12 o'clock, clockwise, for the accuracy, over a
// faint track. Inside, the rank thresholds in lazer's ForRank colours as
// one unbroken ring, each colour meeting the next at its threshold angle:
// D below 70%, C, B, A from 90%, S from 95%, and SS as lazer's 1% sliver
// before 100% (VIRTUAL_SS_PERCENTAGE). The thresholds are grades.js's, so
// the arc ends inside the awarded grade's colour: it's held within that
// region (only SS closes the ring, and an A that missed S, or an S that
// missed SS, keeps just short of the next colour).
const RANKS = { D: [0, 0.7, "#ff5a5a"], C: [0.7, 0.8, "#ff8e5d"], B: [0.8, 0.9, "#e3b130"],
  A: [0.9, 0.95, "#88da20"], S: [0.95, 0.99, "#02b5c3"], SS: [0.99, 1, "#de31ae"] };
const EDGE = 0.5 / 360;
export function ringProgress(accuracy, grade) {
  if (grade === "SS") return 1;
  const fraction = Math.max(0, Math.min(1, accuracy / 100));
  const [from, to] = RANKS[grade] ?? [0, 0.99];
  return Math.min(to - EDGE, Math.max(from && from + EDGE, fraction));
}
function accuracyRing(accuracy, grade, medal) {
  // Use a continuous D stroke beneath the other ranks so SS meets D at 12 o'clock.
  const rankArc = ([from, to, stroke]) => {
    const end = to < 1 ? to + EDGE : to;
    const dash = from === 0 ? "" : ` stroke-dasharray="${((end - from) * 100).toFixed(3)} 100" stroke-dashoffset="${(-from * 100).toFixed(3)}"`;
    return `<circle class="ring-rank" cx="120" cy="120" r="96" pathLength="100" stroke="${stroke}" stroke-width="4"${dash}/>`;
  };
  const p = ringProgress(accuracy, grade);
  // After the sweep, a perfect score needs a closed circle with no dash ends.
  const sweep = (p * 100).toFixed(3);
  const dash = p === 1 ? "" : ` stroke-dasharray="${sweep} 100"`;
  return `<svg viewBox="0 0 240 240" role="img" aria-label="Grade ${medal ? medal + " " : ""}${grade}, ${accuracy.toFixed(2)}% accuracy">
 <defs><linearGradient id="letter" x2="0" y2="1"><stop stop-color="var(--rank-top)"/><stop offset="1" stop-color="var(--rank-bottom)"/></linearGradient></defs>
 <g fill="none" transform="rotate(-90 120 120)">
 <circle class="ring-track" cx="120" cy="120" r="110" stroke="#ffffff1f" stroke-width="12"/>
 ${p > 0 ? `<circle class="ring-accuracy" cx="120" cy="120" r="110" pathLength="100" stroke="#66ccff" stroke-width="12"${dash} style="--sweep:${sweep}"/>` : ""}
 ${Object.values(RANKS).map(rankArc).join("")}
 </g><text class="grade-letter" x="120" y="120" font-size="100" fill="url(#letter)" opacity="0">${grade}</text></svg>`;
}

// Centre the letter's ink, not its em box, on the ring: fonts carry side
// bearings and ascender space, so measure the glyphs' actual bounds in the
// font the screen uses and place the baseline from them. The letter is
// sized by its ink too, so every font fills the ring alike.
const measure = document.createElement("canvas").getContext("2d");
export async function centreGrade(root) {
  const text = root.querySelector(".grade-letter");
  if (!text) return;
  const { fontWeight, fontFamily } = getComputedStyle(text);
  const font = `${fontWeight} 100px ${fontFamily}`;
  try {
    await document.fonts.load(font, text.textContent);
  } catch {}
  if (!text.isConnected) return;
  measure.font = font;
  const m = measure.measureText(text.textContent);
  const width = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
  const height = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  const k = Math.min(78 / height, (text.textContent.length > 1 ? 128 : 104) / width);
  text.setAttribute("font-size", (100 * k).toFixed(2));
  text.setAttribute("x", (120 - (k * (m.actualBoundingBoxRight - m.actualBoundingBoxLeft)) / 2).toFixed(2));
  text.setAttribute("y", (120 + (k * (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent)) / 2).toFixed(2));
  text.removeAttribute("opacity");
}
const card = (title, value, sub = "", color = "") =>
  `<div style="--tone:${color}"><span><b>${title}</b>${value}<small>${sub}</small></span></div>`;
function leaderboard(key, entry) {
  let scores = [];
  let html;
  try {
    scores = JSON.parse(localStorage.getItem(key) || "[]");
    if (entry) {
      scores.push(entry);
      scores.sort((a, b) => b.score - a.score);
      scores = scores.slice(0, 10);
      localStorage.setItem(key, JSON.stringify(scores));
    }
  } catch {
    scores = entry ? [entry] : [];
  }
  html =
    scores
      .map(
        (s, i) =>
          `<div><b>#${i + 1}</b> ${date(s.time)} <strong>${fmt(Number(s.score))} · ${Number(s.accuracy).toFixed(2)}%</strong></div>`,
      )
      .join("") || "Complete a manual run to record a score.";
  return { html, kept: scores.map((s) => s.time) };
}

export function exitResults(root, callback) {
  const bar = root.querySelector(".result-actions");
  if (bar?.inert) return;
  if (!bar || document.body.classList.contains("motion-off") ||
      matchMedia("(prefers-reduced-motion: reduce)").matches) return callback();
  bar.inert = true;
  const slide = bar.animate(
    [{ translate: getComputedStyle(bar).translate }, { translate: "0 calc(100% + 2vh)" }],
    { duration: 160, easing: "ease-in" },
  );
  function finish() {
    bar.inert = false;
    if (!root.hidden && bar.isConnected) callback();
  }
  slide.finished.then(finish, finish);
}

// saved: a ranking entry being reopened. It keeps its own date and is not
// recorded again. Returns the new entry's time and the times still ranked.
// source: the chart's text, for the performance points.
export function showResults(root, run, [name, id, , , , , , , color], rating, map, mods, retries, saved = null, source = null) {
  // A run without stats is a ranking entry saved before replays were kept:
  // only its score, accuracy and grade are known.
  const known = !!run.stats;
  const { score, accuracy, maxCombo, counts } = run.stats ?? {
    score: Number(saved.score),
    accuracy: Number(saved.accuracy),
    maxCombo: saved.maxCombo ?? null,
    counts: null,
  };
  const all = run.objects,
    total = all.length,
    hits = known ? total - counts[0] : null;
  const shown = (value, text) => (value == null ? "—" : (text ?? fmt(value)));
  const healthDepleted = (run.stats ?? saved).healthDepleted;
  const grade = gradeFor({ accuracy, maxCombo, mods, healthDepleted, grade: saved?.grade }, total);
  const medal = medalFor(grade, mods);
  const coverage = (label, items) =>
    card(
      label,
      known ? fmt(items.filter((o) => o.grade > 0).length) : "—",
      " / " + fmt(items.length),
    );
  const offsets = all
    .filter((o) => o.offset != null)
    .map((o) => o.offset / mods.speed);
  const avg = offsets.reduce((x, y) => x + y, 0) / offsets.length;
  const time = saved?.time ?? Date.now();
  const { html: ranks, kept } = leaderboard(
    "rui.results." + id,
    mods.watch || saved ? null : { time, score, accuracy, grade, maxCombo, mods, healthDepleted, replay: true },
  );
  const tags = [
    mods.watch && "Autoplay",
    mods.easy && "Easy",
    mods.nf && "No Fail",
    mods.hard && "Hard Rock",
    mods.hidden && "Hidden",
    mods.mirror && "Mirror",
    mods.speed !== 1 && mods.speed + "×",
  ]
    .filter(Boolean)
    .join(" · ");
  root.dataset.grade = grade;
  root.dataset.medal = medal;
  root.style.setProperty("--grade", "var(--rank)");
  root.classList.remove("extra-open");
  root.innerHTML = `
 <div class="report">
 <div class="report-map"><p class="report-status"><strong>LOCAL</strong> ${tags}</p><h1>${map.title}</h1><p class="report-artist">${map.artist}</p>
 <div class="report-diff" style="--diff:${color ?? "#ffe978"};--star:${starColour(rating)};--star-text:${starText(rating)}"><i class="diff-icon" aria-hidden="true"></i><strong>★ ${rating.toFixed(2)}</strong><span><b>${name}</b> <small>mapped by</small> <b>${map.creator}</b></span></div></div>
 <div class="report-user"><span class="avatar"></span><span><b>${mods.watch ? "Autoplay" : "Mckray"}</b>Achieved on ${date(time)}</span></div>
 <div class="report-score" aria-label="Score"><span>${fmt(score)}</span></div>
 <div class="metrics top">${card("Accuracy", accuracy.toFixed(2) + "%")}${card("Max combo", shown(maxCombo), " / " + fmt(total) + "x")}<div class="pp" title="${known ? "Performance points from rosu-pp-js (lazer): achieved / this play's maximum" : "This score was saved without its judgements"}"><span><b>Performance</b><output>—</output><small></small></span></div></div>
 <div class="metrics grades">${[300, 100, 50, 0].map((v, i) => card(["Great", "Ok", "Meh", "Miss"][i], shown(counts?.[v]), "", ["#71d8ff", "#a5d82c", "#ffd74b", "#ff435b"][i])).join("")}</div>
 <div class="metrics breakdown">${coverage(
   "Circles",
   all.filter((o) => !o.path && !o.spinner),
 )}${coverage(
   "Sliders",
   all.filter((o) => o.path),
 )}${coverage(
   "Spinners",
   all.filter((o) => o.spinner),
 )}${card("Retries", shown(retries))}</div>
 </div>
 <div class="grade-panel">
 <div class="ring">${accuracyRing(accuracy, grade, medal)}</div>
 <div class="hero-score" aria-hidden="true"><span>${fmt(score)}</span></div>
 <div hidden class="extra" id="rank-list"><h3>Local ranking</h3>${ranks}</div>
 <div hidden class="extra" id="extra-stats"><h3>More statistics</h3>
 <div>Objects hit <strong>${shown(hits)} / ${fmt(total)}</strong></div>
 <div>Hit rate <strong>${known ? ((100 * hits) / total).toFixed(2) + "%" : "—"}</strong></div>
 <div>Perfect hits <strong>${known ? ((100 * counts[300]) / total).toFixed(2) + "%" : "—"}</strong></div>
 <div>Early taps <strong>${offsets.filter((n) => n < 0).length}</strong></div>
 <div>Late taps <strong>${offsets.filter((n) => n > 0).length}</strong></div>
 <div>Mean offset <strong>${offsets.length ? avg.toFixed(1) + " ms" : "—"}</strong></div></div>
 </div>
 <div class="result-actions"></div>`;
  const bar = root.querySelector(".result-actions");
  const tabs = [];
  for (const [action, label, icon] of [
    ["exit", "Back", ChevronLeft],
    ["rank-list", "Ranking", Trophy],
    ["extra-stats", "More statistics", ChartColumn],
    known && ["replay", "Watch replay", Film],
    ["again", "Play again", RotateCw],
  ].filter(Boolean)) {
    const b = document.createElement("button");
    b.dataset.action = action;
    const span = document.createElement("span");
    // As in osu!lazer, the two actions on the right read label first.
    if (action === "replay" || action === "again") span.append(label, createElement(icon));
    else span.append(createElement(icon), label);
    b.append(span);
    bar.append(b);
    const panel = root.querySelector("#" + action);
    if (!panel) continue;
    tabs.push([b, panel]);
    b.setAttribute("aria-pressed", "false");
    b.onclick = () => {
      const open = panel.hidden;
      for (const [btn, p] of tabs) {
        p.hidden = !open || panel !== p;
        btn.setAttribute("aria-pressed", !p.hidden);
      }
      root.classList.toggle("extra-open", open);
      if (open) panel.scrollIntoView({ block: "nearest" });
    };
  }
  centreGrade(root);
  // Performance loads after the screen: rosu-pp runs in a worker.
  const pp = root.querySelector(".pp");
  const request = (root.ppRequest = {});
  if (known)
    performance(source, mods, run.stats, total)
      .then(({ pp: value, max }) => {
        if (root.ppRequest !== request) return;
        pp.querySelector("output").textContent = fmt(Math.round(value));
        pp.querySelector("small").textContent = " / " + fmt(Math.round(max)) + "pp";
      })
      .catch(() => {});
  return { time, kept, recorded: !mods.watch && !saved };
}
