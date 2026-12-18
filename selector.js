import {
  CalendarDays,
  Wrench,
  Clock,
  Gauge,
  Layers,
  BookOpen,
  createElement,
} from "lucide";
import "./selector.css";

const $ = (s) => document.querySelector(s);
const charts = import.meta.glob("./autoplay/*.txt", {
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

async function density(element, id) {
  try {
    const chart = await charts["./autoplay/" + id + ".txt"]();
    if (!element.isConnected) return;
    const counts = Array(131).fill(0);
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

export function renderDetails(entry, map, speed) {
  const preview = $("#preview");
  const [month] = entry.tag.split(" · ");
  const primary = $("#info-tab"),
    secondary = $("#more-tab");
  secondary.textContent = map ? "Ranking" : "Build notes";
  if (map) {
    meta([
      [Layers, map[2].toLocaleString("en-US") + " objects"],
      [Clock, "04:21"],
      [Gauge, Math.round(222.22 * speed) + " BPM"],
    ]);
  } else {
    meta([
      [CalendarDays, month],
      [Wrench, entry.tools.length + " tools"],
      [BookOpen, entry.sections.length + " sections"],
    ]);
  }
  function display(more) {
    primary.setAttribute("aria-pressed", !more);
    secondary.setAttribute("aria-pressed", more);
    if (!map) {
      if (more) {
        preview.innerHTML = entry.sections
          .map(([title, content]) => slab(`<b>${title}</b><p>${content}</p>`))
          .join("");
      } else {
        preview.innerHTML =
          slab(
            `<div class="specs">${fields([
              ["Creator", "Ruiqian Zhang"],
              [
                "Source",
                `<a target="_blank" rel="noopener" href="${entry.url}">ruiqian.dev ↗</a>`,
              ],
              ["Field", entry.category],
            ])}</div><b>Tools</b><p>${entry.tools.join(" · ")}</p>`,
          ) +
          slab(`<b>Overview</b><p>${entry.summary}</p>`);
      }
      return;
    }
    const [name, id, count, , circles, sliders] = map;
    let scores = [];
    try {
      scores = JSON.parse(localStorage.getItem("rui.results." + id) || "[]")
        .filter((s) => Number.isFinite(s?.score) && Number.isFinite(s.accuracy));
    } catch {}
    if (more) {
      preview.innerHTML = slab(
        "<b>Local ranking · " +
          name +
          "</b>" +
          (scores.length
            ? scores
                .map(
                  (s, i) =>
                    `<p>#${i + 1} · ${Number(s.score).toLocaleString()} · ${Number(s.accuracy).toFixed(2)}%</p>`,
                )
                .join("")
            : "<p>No records yet. Finish a manual run to save a score.</p>"),
      );
      return;
    }
    preview.innerHTML =
      slab(
        `<div class="specs">${fields([
          ["Creator", "FrenZ396"],
          [
            "Source",
            '<a href="https://osu.ppy.sh/beatmapsets/1074758" target="_blank" rel="noopener">osu! ↗</a>',
          ],
          ["Artist", "xi"],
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
    density(preview.querySelector(".density"), id);
  }
  primary.onclick = () => display(false);
  secondary.onclick = () => display(true);
  display(false);
}
