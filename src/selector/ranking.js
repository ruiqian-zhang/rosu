import countryFlag from "../assets/china.svg";
import "./ranking.css";
import { gradeFor, medalFor } from "../game/grades.js";

function age(time) {
  if (!Number.isFinite(time)) return "—";
  const minutes = Math.max(0, Math.floor((Date.now() - time) / 60000));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return minutes + (minutes === 1 ? " min" : " mins");
  if (minutes < 1440) return Math.floor(minutes / 60) + "h";
  return Math.floor(minutes / 1440) + "d";
}

// Mod acronyms, as osu! players write them (HD HR DT). Speed mods follow the saved rate.
function modTags(mods = {}) {
  const { speed = 1, pitch } = mods;
  const rate = speed === 1 ? null
    : speed === 0.75 ? (pitch ? "DC" : "HT")
    : speed === 1.5 ? (pitch ? "NC" : "DT")
    : speed + "×";
  return [mods.easy && "EZ", mods.nf && "NF", speed < 1 && rate, mods.hidden && "HD",
    mods.hard && "HR", speed > 1 && rate, mods.mirror && "MR"].filter(Boolean);
}

// Display order can change with sorting. Reopen the original score by index.
export function rankRow(score, originalIndex, displayIndex, objectCount) {
  const grade = gradeFor(score, objectCount);
  const medal = medalFor(grade, score.mods);
  const combo = Number.isFinite(score.maxCombo) ? score.maxCombo + "×" : "—";
  const tags = modTags(score.mods);
  const title = score.replay
    ? "View results and replay"
    : "View results (no replay saved for this score)";
  return `<button class="rank-row" data-grade="${grade}" data-medal="${medal}" data-index="${originalIndex}" title="${title}">
    <span class="rank-number">#${displayIndex + 1}</span>
    <span class="rank-portrait"><span class="avatar"></span></span>
    <span class="rank-player"><span class="rank-from"><img src="${countryFlag}" alt="China"><span class="rank-age">${age(score.time)}</span></span><span class="rank-name">Mckray</span></span>
    <span class="rank-stats">
      <span class="rank-value"><span>Max combo</span>${combo}</span>
      <span class="rank-value"><span>Accuracy</span>${score.accuracy.toFixed(2)}%</span>
      <span class="rank-value rank-mods"><span>Mods</span>${tags.join(" ") || "—"}</span>
    </span>
    <span class="rank-score">${score.score.toLocaleString("en-US")}</span>
    <span class="rank-grade" aria-label="${medal} ${grade}">${grade}</span>
  </button>`;
}
