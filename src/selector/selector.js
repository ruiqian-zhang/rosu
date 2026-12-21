import {
  CalendarDays,
  Wrench,
  Clock,
  Gauge,
  Layers,
  Trophy,
  createElement,
} from "lucide";
import "./selector.css";
import { rankRow } from "./ranking.js";
import { parseChart } from "../game/chart.js";
import { loadReplay, scoreReplay, unpackFrames } from "../game/replays.js";

const $ = (s) => document.querySelector(s);
const charts = import.meta.glob("../assets/beatmaps/**/*.txt", {
  query: "?raw",
  import: "default",
});
const fields = (items) =>
  items
    .map(([name, value]) => `<div><b>${name}</b><span>${value}</span></div>`)
    .join("");
const slab = (content) => `<div class="slab">${content}</div>`;
const meta = (items) => {
  const stats = $("#meta-line");
  const favorite = $("#favorite");
  stats.querySelectorAll("span").forEach(part => part.remove());
  for (const [glyph, value] of items) {
    const part = document.createElement("span");
    part.append(createElement(glyph), value);
    if (stats.firstElementChild === favorite) stats.prepend(part);
    else stats.append(part);
  }
};

async function density(element, path, duration) {
  try {
    const chart = await charts[path]();
    if (!element.isConnected) return;
    const counts = Array(Math.ceil(duration / 2) + 1).fill(0);
    for (const line of chart.split("[HitObjects]")[1].trim().split(/\r?\n/)) {
      const time = Number(line.split(",")[2]);
      if (Number.isFinite(time)) counts[Math.floor(time / 2000)]++;
    }
    const peak = Math.max(...counts);
    element.innerHTML = counts
      .map((n) => `<i style="height:${Math.max(3, (n / peak) * 100)}%"></i>`)
      .join("");
    element.title = "Peak of " + peak + " objects in two seconds";
  } catch {
    element.textContent = "Chart unavailable";
  }
}

// The tab picked on a beatmap (Details or Ranking) carries over to the next
// beatmap for the session. Projects have no tabs and leave it alone.
let ranking = false;
// Measure both tabs only when their layout changes. The shared underline can
// then reverse mid-slide without any per-click measurement or rounded widths.
const tabs = $(".detail-tabs");
const tabSize = new ResizeObserver(() => {
  const info = $("#info-tab").getBoundingClientRect();
  const more = $("#more-tab").getBoundingClientRect();
  if (!info.width) return;
  tabs.style.setProperty("--details-width", info.width + "px");
  if (more.width) {
    tabs.style.setProperty("--ranking-left", more.left - info.left + "px");
    tabs.style.setProperty("--ranking-width", more.width + "px");
  }
});
tabSize.observe(tabs);
tabSize.observe($("#info-tab"));
tabSize.observe($("#more-tab"));

// Older entries kept combo and mod information only in the replay. Recover
// it once, on demand, without changing the player's saved scores.
const legacyStats = new Map();
export function missingReplayStats(score) {
  return score?.replay &&
    (score.maxCombo == null || (score.mods?.nf && score.healthDepleted == null));
}
export function recoverReplayStats(map, score) {
  const key = map[1] + ":" + score.time;
  if (!legacyStats.has(key))
    legacyStats.set(key, replayStats(map, score).catch(() => ({})));
  return legacyStats.get(key);
}
async function replayStats(map, score) {
  const saved = await loadReplay(map[1], score.time);
  if (!saved?.frames) return { replay: false };
  const chart = parseChart(await charts[map[10]](), saved.mods);
  const { stats } = scoreReplay(chart, unpackFrames(saved.frames));
  return { mods: saved.mods, maxCombo: stats.maxCombo, healthDepleted: stats.healthDepleted };
}

// The summary skews from its top right. The controls and rows skew about
// their centres, so measure each centre from that same origin, gaps included.
let edgeFrame;
const edgeObserver = new ResizeObserver(() => {
  cancelAnimationFrame(edgeFrame);
  edgeFrame = requestAnimationFrame(positionEdges);
});
// Sideways phones keep every score as wide as the first: following the
// diagonal all the way down would narrow each row further as the list grows.
const sideways = matchMedia("(orientation: landscape) and (max-height: 560px)");
function positionEdges() {
  const origin = $("#library .summary").getBoundingClientRect().top;
  const rows = [...document.querySelectorAll("#preview > :is(.slab,.rank-row)")];
  if (!$("#rank-tools").hidden) rows.unshift($("#rank-tools"));
  const centers = rows.map(row => {
    const target = row.id === "rank-tools" ? $("#rank-mods") : row;
    const rect = target.getBoundingClientRect();
    return rect.top + rect.height / 2 - origin;
  });
  const first = rows.findIndex(row => row.classList.contains("rank-row"));
  const even = sideways.matches && first >= 0;
  let changed = false;
  rows.forEach((row, i) => {
    const level = even && i > first ? centers[first] : centers[i];
    const y = level.toFixed(2) + "px";
    if (row.style.getPropertyValue("--edge-y") !== y) {
      row.style.setProperty("--edge-y", y);
      changed = true;
    }
  });
  return changed;
}
function alignEdges(preview) {
  edgeObserver.disconnect();
  edgeObserver.observe($("#library .summary"));
  edgeObserver.observe($("#library .transport"));
  edgeObserver.observe($("#rank-tools"));
  for (const row of preview.children) edgeObserver.observe(row);
}

function matchesMods(saved, current) {
  if (!saved) return false;
  return (saved.speed ?? 1) === current.speed &&
    ["easy", "hard", "hidden", "nf", "mirror", "pitch"].every(
      key => !!saved[key] === !!current[key],
    );
}

// Where the details column scrolls (sideways phones). A new selection or tab
// starts from the title: a shorter tab would otherwise keep the old offset
// and leave the title cut off above the leaderboard.
let shown = null;
function scrollDetailsToTop() {
  $("#library .details").scrollTop = 0;
}

export function renderDetails(entry, map, mods) {
  const { speed } = mods;
  const tools = $("#rank-tools"), scope = $("#rank-scope"),
    sort = $("#rank-sort"), filter = $("#rank-mods");
  const set = entry.map;
  const preview = $("#preview");
  const [month] = entry.tag.split(" · ");
  const primary = $("#info-tab"),
    secondary = $("#more-tab");
  // Projects show their details directly; only beatmaps get the tab bar.
  $("#library .transport").hidden = !map;
  if (shown?.entry !== entry || shown?.map !== map) scrollDetailsToTop();
  shown = { entry, map };
  let scores = [];
  if (map) {
    try {
      scores = JSON.parse(localStorage.getItem("rui.results." + map[1]) || "[]")
        .filter((s) => Number.isFinite(s?.score) && Number.isFinite(s.accuracy));
    } catch {}
  }
  let checkedReplays = false;
  async function recoverScores() {
    checkedReplays = true;
    const older = scores.filter(missingReplayStats);
    if (!older.length) return;
    for (const score of older) {
      if (secondary.onclick !== showRanking) return;
      Object.assign(score, await recoverReplayStats(map, score));
    }
    if (secondary.onclick === showRanking && ranking) display(true);
  }
  if (map) {
    meta([
      [Layers, map[2].toLocaleString("en-US") + " objects"],
      [Clock, Math.floor(set.duration / 60).toString().padStart(2, "0") + ":" +
        (set.duration % 60).toString().padStart(2, "0")],
      [Gauge, Math.round(set.bpm * speed) + " BPM"],
    ]);
  } else {
    meta([
      [CalendarDays, month],
      [Wrench, entry.tools.length + " tools"],
    ]);
  }
  function display(more) {
    render(more);
    alignEdges(preview);
    // Place the new rows before they first paint: the observer's pass waits a
    // frame, and rows without --edge-y paint too wide. Narrowing can rewrap
    // text and move later rows, so repeat until it settles.
    for (let i = 0; i < 3 && positionEdges(); i++);
  }
  function render(more) {
    more = more && !!map;
    tools.hidden = !more;
    preview.classList.toggle("ranking", more);
    primary.setAttribute("aria-pressed", !more);
    secondary.setAttribute("aria-pressed", more);
    if (!map) {
      preview.innerHTML =
        slab(
          `<div class="specs">${fields([
            ["Creator", "Ruiqian Zhang"],
            [
              "Source",
              `<a target="_blank" rel="noopener" href="${entry.url}">ruiqian.dev ↗</a>`,
            ],
            ["Field", entry.field ?? entry.category],
          ])}</div><b>Tools</b><p>${entry.tools.join(" · ")}</p>`,
        ) +
        slab(`<b>Overview</b><p>${entry.summary}</p>`);
      return;
    }
    const [name, , count, , circles, sliders] = map;
    if (more) {
      if (!checkedReplays) recoverScores();
      const selected = filter.getAttribute("aria-pressed") === "true";
      const rows = scores.map((score, index) => ({ score, index }))
        .filter(({ score }) => scope.value === "local" || score.replay)
        .filter(({ score }) => !selected || matchesMods(score.mods, mods))
        .sort((a, b) => (b.score[sort.value] ?? -1) - (a.score[sort.value] ?? -1));
      if (rows.length) {
        preview.innerHTML = rows.map(({ score, index }, rank) =>
          rankRow(score, index, rank, count),
        ).join("");
      } else {
        const empty = document.createElement("div");
        empty.className = "rank-empty";
        // With no scores at all, phones drop the (useless) scope and sort row.
        empty.classList.toggle("unplayed", !scores.length);
        empty.innerHTML = scores.length
          ? "<strong>No matching scores</strong><p>Try another scope or turn off Selected Mods.</p>"
          : "<strong>No scores yet</strong><p>Play this difficulty to set the first score!</p>";
        const icon = createElement(Trophy);
        icon.setAttribute("aria-hidden", "true");
        empty.prepend(icon);
        preview.replaceChildren(empty);
      }
      return;
    }
    preview.innerHTML =
      slab(
        `<div class="specs">${fields([
          ["Creator", set.creator],
          [
            "Source",
            `<a href="https://osu.ppy.sh/beatmapsets/${set.set}" target="_blank" rel="noopener">osu! ↗</a>`,
          ],
          ["Artist", set.artist],
          ["Mode", "Standard"],
          ["Difficulty", name],
          [
            "Local best",
            scores.length
              ? Number(scores[0].score).toLocaleString()
              : "Unplayed",
          ],
        ])}</div>`,
      ) +
      slab(
        `<div class="specs">${fields(
          [
            ["Circles", circles],
            ["Sliders", sliders],
            ["Spinners", count - circles - sliders],
          ].map(([key, n]) => [
            key,
            Math.round((n / count) * 1000) / 10 +
              '%<meter min="0" max="' +
              count +
              '" value="' +
              n +
              '"></meter>',
          ]),
        )}</div>`,
      ) +
      slab('<b>Object density</b><div class="density"></div>');
    density(preview.querySelector(".density"), map[10], set.duration);
  }
  sort.onchange = scope.onchange = () => display(true);
  filter.onclick = () => {
    filter.setAttribute("aria-pressed", filter.getAttribute("aria-pressed") !== "true");
    display(true);
  };
  primary.onclick = () => {
    ranking = false;
    scrollDetailsToTop();
    display(false);
  };
  function showRanking() {
    ranking = true;
    scrollDetailsToTop();
    display(true);
  }
  secondary.onclick = showRanking;
  display(ranking);
}
