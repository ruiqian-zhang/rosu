// node analyze.mjs file1.json file2.json ...  → markdown summary on stdout
import { readFileSync } from "node:fs";
const q = (arr, p) => {
  if (!arr.length) return NaN;
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(p * s.length))];
};
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const f2 = (x) => (Number.isFinite(x) ? x.toFixed(2) : "–");
function gameClock(frames) {
  // Gameplay time from the progress bar (time / end); recover end by least squares against the audio clock.
  const fr = frames.filter((f) => f.g > 0 && f.g < 1);
  if (fr.length < 100) return null;
  const end = fr.reduce((s, f) => s + f.a * f.g, 0) / fr.reduce((s, f) => s + f.g * f.g, 0);
  const xs = fr.map((f) => f.ts), au = fr.map((f) => f.a), gm = fr.map((f) => f.g * end);
  const n = fr.length, mx = mean(xs), my = mean(au);
  let sxy = 0, sxx = 0;
  for (let i = 0; i < n; i++) (sxy += (xs[i] - mx) * (au[i] - my)), (sxx += (xs[i] - mx) ** 2);
  const k = sxy / sxx, line = (x) => my + k * (x - mx);
  // Offset from the audio trend line, detrended so a small error in the recovered map end
  // (a scale error that grows through the run) does not read as jitter.
  const raw = gm.map((g, i) => g - line(xs[i]));
  const o = mean(raw), mr = mean(xs);
  let sox = 0;
  for (let i = 0; i < n; i++) sox += (xs[i] - mr) * (raw[i] - o);
  const off = raw.map((v, i) => v - (sox / sxx) * (xs[i] - mr));
  const gd = gm.slice(1).map((g, i) => g - gm[i]);
  const step = gd.map((d, i) => d - k * (xs[i + 1] - xs[i]));
  return { gStalePct: (100 * gd.filter((d) => d === 0).length) / gd.length, gBackwards: gd.filter((d) => d < 0).length, gOffset: o, gJitterSd: Math.sqrt(mean(off.map((v) => (v - o) ** 2))), gStepErrP99: q(step.map(Math.abs), 0.99), gErrP99: q(off.map((v) => Math.abs(v - o)), 0.99) };
}
function stats(frames, R) {
  const dt = frames.slice(1).map((f, i) => f.ts - frames[i].ts);
  const missed = dt.reduce((m, d) => m + Math.max(0, Math.round(d / R) - 1), 0);
  const long = dt.filter((d) => d > 1.5 * R).length;
  const dur = frames.at(-1).ts - frames[0].ts;
  // Audio clock vs frame clock.
  const ad = frames.slice(1).map((f, i) => f.a - frames[i].a);
  const stale = ad.filter((d) => d === 0).length;
  const n = frames.length;
  const xs = frames.map((f) => f.ts), ys = frames.map((f) => f.a);
  const mx = mean(xs), my = mean(ys);
  let sxy = 0, sxx = 0;
  for (let i = 0; i < n; i++) (sxy += (xs[i] - mx) * (ys[i] - my)), (sxx += (xs[i] - mx) ** 2);
  const slope = sxy / sxx;
  const res = xs.map((x, i) => ys[i] - (my + slope * (x - mx)));
  // Per-frame error of the audio clock against a perfectly smooth clock.
  const step = ad.map((d, i) => d - slope * dt[i]);
  return {
    frames: n,
    seconds: dur / 1000,
    fps: (n - 1) / (dur / 1000),
    p50: q(dt, 0.5), p95: q(dt, 0.95), p99: q(dt, 0.99), p999: q(dt, 0.999), max: Math.max(...dt),
    missed, missedPct: (100 * missed) / (dur / R), long,
    renderMean: mean(frames.map((f) => f.render)), renderP95: q(frames.map((f) => f.render), 0.95), renderP99: q(frames.map((f) => f.render), 0.99), renderMax: Math.max(...frames.map((f) => f.render)),
    otherMean: mean(frames.map((f) => f.other)), otherP99: q(frames.map((f) => f.other), 0.99),
    stalePct: (100 * stale) / ad.length,
    audioStepMedian: q(ad.filter((d) => d > 0), 0.5),
    driftPct: (slope - 1) * 100,
    jitterSd: Math.sqrt(mean(res.map((r) => r * r))),
    stepErrP99: q(step.map(Math.abs), 0.99),
    ...gameClock(frames),
  };
}
const runs = process.argv.slice(2).map((p) => JSON.parse(readFileSync(p, "utf8")));
const rows = [];
for (const r of runs) {
  const idle = r.idle.slice(1).map((t, i) => t - r.idle[i]);
  const all = r.frames.filter((f) => f.a >= 0);
  const R = q(all.slice(1).map((f, i) => f.ts - all[i].ts), 0.5) || q(idle, 0.5);
  const label = `${r.browser.replace("chromium:", "")} ${r.version ?? ""} · ${r.difficulty}`;
  const play = all.filter((f) => f.a > 1500); // skip the lead-in
  const [d0, d1] = (process.env.DENSE || (all.at(-1).a > 200000 ? "170-200" : "40-60")).split("-").map((s) => s * 1000);
  const dense = all.filter((f) => f.a >= d0 && f.a < d1);
  rows.push({ label, R, idleR: q(idle, 0.5), env: r.env, whole: stats(play, R), dense: dense.length > 10 ? stats(dense, R) : null, names: r.names, support: r.support, windows: perWindow(all, R) });
}
function perWindow(frames, R) {
  const out = [];
  for (let w = 0; w < 26; w++) {
    const fr = frames.filter((f) => f.a >= w * 10000 && f.a < w * 10000 + 10000);
    if (fr.length < 10) continue;
    const s = stats(fr, R);
    out.push([w * 10, s.p99, s.missed, s.renderMean, s.renderP99]);
  }
  return out;
}
const cols = [
  ["fps", "avg fps"], ["p50", "p50 ms"], ["p95", "p95 ms"], ["p99", "p99 ms"], ["p999", "p99.9 ms"], ["max", "max ms"],
  ["missed", "missed vsyncs"], ["missedPct", "missed %"], ["renderMean", "render mean ms"], ["renderP99", "render p99 ms"], ["renderMax", "render max ms"], ["otherMean", "menu loop mean ms"],
  ["stalePct", "audio clock stale %"], ["audioStepMedian", "audio step ms"], ["jitterSd", "audio jitter sd ms"], ["stepErrP99", "audio step err p99 ms"], ["driftPct", "drift %"],
  ["gStalePct", "game clock stale %"], ["gBackwards", "game clock backwards"], ["gOffset", "game vs audio offset ms"], ["gJitterSd", "game clock jitter sd ms"], ["gErrP99", "game clock err p99 ms"], ["gStepErrP99", "game step err p99 ms"],
];
for (const part of ["whole", "dense"]) {
  console.log(`\n### ${part === "whole" ? "Whole run (after 1.5 s lead-in)" : "Dense section (" + (process.env.DENSE || "170–200 s for FREEDOM DiVE, 40–60 s for circles!") + ")"}\n`);
  console.log("| metric | " + rows.map((r) => r.label).join(" | ") + " |");
  console.log("|---|" + rows.map(() => "---:").join("|") + "|");
  for (const [k, name] of cols) console.log(`| ${name} | ` + rows.map((r) => (r[part] ? f2(r[part][k]) : "–")).join(" | ") + " |");
}
console.log("\n### Per 10 s window: p99 frame ms / missed / render mean ms\n");
console.log("| s | " + rows.map((r) => r.label).join(" | ") + " |");
console.log("|---|" + rows.map(() => "---").join("|") + "|");
const ws = [...new Set(rows.flatMap((r) => r.windows.map((w) => w[0])))].sort((a, b) => a - b);
for (const w of ws) console.log(`| ${w} | ` + rows.map((r) => { const x = r.windows.find((y) => y[0] === w); return x ? `${f2(x[1])} / ${x[2]} / ${f2(x[3])}` : "–"; }).join(" | ") + " |");
console.log("\n### Environment\n");
for (const r of rows) {
  console.log(`- **${r.label}**: ${r.env.w}×${r.env.h} CSS px, DPR ${r.env.dpr}, field canvas ${r.env.field.join("×")}, refresh ≈ ${f2(1000 / r.R)} Hz (idle ${f2(1000 / r.idleR)} Hz), WebGL "${r.env.gl.renderer}"`);
  console.log(`  - rAF callback totals (ms): ${Object.entries(r.names).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => k + " " + v.toFixed(0)).join(", ")}`);
  if (r.support && typeof r.support === "object") {
    const s = r.support;
    console.log(`  - compositor ${s.compositor} (remote ${s.remote}), adapter ${s.adapter} driver ${s.driver}, second adapter ${s.adapter2}, prefs ${JSON.stringify(s.prefs)}`);
  }
}
