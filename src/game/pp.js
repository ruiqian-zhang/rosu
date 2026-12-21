// Asks the pp worker for a run's performance and the play's maximum. The
// worker (and its 800 kB of WebAssembly) loads on the first results screen.
let worker,
  serial = 0;
const pending = new Map();

// Mod acronyms as rosu-pp reads them; Mirror and Autoplay don't change pp.
export function modAcronyms(mods = {}) {
  const speed = mods.speed ?? 1;
  return [
    mods.easy && "EZ",
    mods.nf && "NF",
    speed < 1 && (mods.pitch ? "DC" : "HT"),
    mods.hidden && "HD",
    mods.hard && "HR",
    speed > 1 && (mods.pitch ? "NC" : "DT"),
    mods.touch && "TD",
  ]
    .filter(Boolean)
    .join("");
}

export function performance(source, mods, stats, objects) {
  if (!source || !stats) return Promise.reject(new Error("No chart or judgements"));
  if (!worker) {
    worker = new Worker(new URL("./pp-worker.js", import.meta.url), { type: "module" });
    worker.onmessage = ({ data }) => {
      const request = pending.get(data.id);
      pending.delete(data.id);
      if (data.error) request?.reject(new Error(data.error));
      else request?.resolve(data);
    };
  }
  const id = ++serial;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    worker.postMessage({
      id,
      source,
      mods: modAcronyms(mods),
      counts: stats.counts,
      combo: stats.maxCombo,
      objects,
    });
  });
}
