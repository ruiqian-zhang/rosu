import { gradeFor, medalFor } from "./grades.js";
import "./results.css";
import {
  createElement,
  ChevronLeft,
  ChartColumn,
  Trophy,
  Folder,
  Film,
  RotateCw,
} from "lucide";

const fmt = (n) => n.toLocaleString("en-US");
const date = (t) =>
  new Date(t).toLocaleString(undefined, {
    dateStyle: "short",
    timeStyle: "short",
  });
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
export function showResults(root, run, [name, id], rating, map, mods, retries, saved = null) {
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
  root.style.setProperty("--grade", "var(--grade-color)");
  root.innerHTML = `
 <div class="report">
 <div class="report-map"><strong>LOCAL</strong> ${tags}<h1>${map.title}</h1>${map.artist}
 <div><strong>★ ${rating.toFixed(2)}</strong> <b>${name}</b> mapped by ${map.creator}</div></div>
 <div class="report-user"><span class="avatar"></span><span><b>${mods.watch ? "Autoplay" : "Mckray"}</b>Achieved on ${date(time)}</span></div>
 <div class="report-score" aria-label="Score"><span>${fmt(score)}</span></div>
 <div class="metrics">${card("Accuracy", accuracy.toFixed(2) + "%")}${card("Max combo", shown(maxCombo), " / " + fmt(total) + "×")}${card("Hit rate", shown(hits, ((100 * hits) / total).toFixed(2) + "%"))}</div>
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
 <svg viewBox="0 0 240 240" role="img" aria-label="Grade ${medal ? medal + " " : ""}${grade}">
 <defs><linearGradient id="letter" x2="0" y2="1"><stop stop-color="var(--grade)"/><stop offset="1" stop-color="color-mix(in srgb,var(--grade),black 46%)"/></linearGradient></defs>
 <g fill="none" stroke-linecap="round" stroke-width="11" transform="rotate(-90 120 120)">
 <circle cx="120" cy="120" r="108" stroke="#ffffff22"/>
 ${[
   [0, 70, "#ff5e5c"],
   [70, 80, "#ff9758"],
   [80, 90, "#ebbb38"],
   [90, 95, "#85dc29"],
   [95, 100, "var(--grade)"],
 ]
   .map(([a, b, c]) =>
     accuracy > a
       ? `<circle pathLength="100" cx="120" cy="120" r="108" stroke="${c}" stroke-dasharray="${Math.min(b, accuracy) - a} 100" stroke-dashoffset="-${a}"/>`
       : "",
   )
   .join("")}
 </g><text x="120" y="122" dominant-baseline="central" text-anchor="middle" font-family="Fredoka" font-weight="600" font-size="${grade === "SS" ? 111 : 176}" fill="url(#letter)" stroke="white" stroke-width="3">${grade}</text></svg>
 <div hidden class="extra" id="rank-list"><h3>Local ranking</h3>${ranks}</div>
 <div hidden class="extra" id="extra-stats"><h3>More statistics</h3>
 <div>Objects hit <strong>${shown(hits)} / ${fmt(total)}</strong></div>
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
    ["picker", "Catalogue", Folder],
    known && ["replay", "Watch replay", Film],
    ["again", "Play again", RotateCw],
  ].filter(Boolean)) {
    const b = document.createElement("button");
    b.dataset.action = action;
    const span = document.createElement("span");
    span.append(createElement(icon), label);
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
      root.querySelector(".grade-panel svg").style.display = open
        ? "none"
        : "block";
      if (open) panel.scrollIntoView({ block: "nearest" });
    };
  }
  return { time, kept, recorded: !mods.watch && !saved };
}
