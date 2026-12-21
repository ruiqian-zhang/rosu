import { createRun } from "./judgement.js";

// Replays of ranked local runs, kept in IndexedDB because a run's input
// frames are far larger than localStorage allows. Each record is keyed by the
// difficulty's score id and the score's time, matching its ranking entry.
const DB = "rosu-replays",
  STORE = "replays";
let opening;
function db() {
  opening ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return opening;
}
async function transact(mode, work) {
  const store = (await db()).transaction(STORE, mode).objectStore(STORE);
  return new Promise((resolve, reject) => {
    const request = work(store);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
const key = (id, time) => id + ":" + time;

// Frames are [time, x, y, held] with held === null for a tap. Pack them into
// one typed array: held becomes 1 or 0, and a tap becomes -1.
export function packFrames(frames) {
  const packed = new Float64Array(frames.length * 4);
  frames.forEach(([t, x, y, held], i) => {
    packed.set([t, x, y, held === null ? -1 : held ? 1 : 0], i * 4);
  });
  return packed;
}
export function unpackFrames(packed) {
  const frames = [];
  for (let i = 0; i < packed.length; i += 4) {
    const held = packed[i + 3];
    frames.push([packed[i], packed[i + 1], packed[i + 2], held < 0 ? null : held > 0]);
  }
  return frames;
}

export function saveReplay(id, time, record) {
  return transact("readwrite", (store) => store.put(record, key(id, time)));
}
export function loadReplay(id, time) {
  return transact("readonly", (store) => store.get(key(id, time)));
}
export async function clearReplays() {
  if (!window.indexedDB) return;
  const tx = (await db()).transaction(STORE, "readwrite");
  return new Promise((resolve, reject) => {
    tx.oncomplete = resolve;
    tx.onabort = () => reject(tx.error);
    tx.objectStore(STORE).clear();
  });
}
export function scoreReplay(chart, frames) {
  const run = createRun(chart, false);
  const at = { x: 256, y: 192 };
  for (const [t, x, y, held] of frames) {
    at.x = x;
    at.y = y;
    if (held === null) run.tap(t, at);
    else run.update(t, at, held);
  }
  return run;
}
// Drop replays whose scores fell out of the difficulty's top ten.
export async function pruneReplays(id, keep) {
  const keys = await transact("readonly", (store) => store.getAllKeys());
  const kept = new Set(keep.map((time) => key(id, time)));
  for (const k of keys)
    if (String(k).startsWith(id + ":") && !kept.has(k))
      await transact("readwrite", (store) => store.delete(k));
}
