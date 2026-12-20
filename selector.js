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

const $ = (s) => document.querySelector(s);
const charts = import.meta.glob("./autoplay/**/*.txt", {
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
// beatmap for the session. Projects only show Details but leave it alone.
let ranking = false;

export function renderDetails(entry, map, speed) {
  const set = entry.map;
  const preview = $("#preview");
  const [month] = entry.tag.split(" · ");
  const primary = $("#info-tab"),
    secondary = $("#more-tab");
  // Projects only have Details; beatmap difficulties add a Ranking tab.
  secondary.textContent = "Ranking";
  secondary.hidden = !map;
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
    more = more && !!map;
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
    const [name, id, count, , circles, sliders] = map;
    let scores = [];
    try {
      scores = JSON.parse(localStorage.getItem("rui.results." + id) || "[]")
        .filter((s) => Number.isFinite(s?.score) && Number.isFinite(s.accuracy));
    } catch {}
    if (more) {
      if (!scores.length) {
        // Empty leaderboard: a centered placeholder instead of a slab.
        const empty = document.createElement("div");
        empty.className = "rank-empty";
        empty.innerHTML =
          "<strong>No scores yet</strong><p>Play this difficulty to set the first score!</p>";
        const icon = createElement(Trophy);
        icon.setAttribute("aria-hidden", "true");
        empty.prepend(icon);
        preview.replaceChildren(empty);
        return;
      }
      preview.innerHTML = slab(
        "<b>Local ranking · " +
          name +
          "</b>" +
          scores
            .map(
              (s, i) =>
                // Each entry reopens its results screen; those saved
                // with a replay can also be watched.
                `<button class="rank-row" data-index="${i}" title="${
                  s.replay ? "View results and replay" : "View results (no replay saved for this score)"
                }"><span>#${i + 1} · ${Number(s.score).toLocaleString()} · ${Number(s.accuracy).toFixed(2)}%</span><em>${
                  s.replay ? "Results · Replay" : "Results"
                } ›</em></button>`,
            )
            .join(""),
      );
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
  primary.onclick = () => {
    if (map) ranking = false;
    display(false);
  };
  secondary.onclick = () => {
    ranking = true;
    display(true);
  };
  display(ranking);
}
