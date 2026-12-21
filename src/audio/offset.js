// Store absolute timing estimates in real milliseconds. A positive offset
// delays the playfield relative to the music, including at non-1x speeds.
export const offsetKey = "rosu.timing";
const clamp = (ms) => Math.max(-200, Math.min(200, Math.round(ms)));
function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return (sorted[mid] + sorted[sorted.length - 1 - mid]) / 2;
}

export function readTiming() {
  try {
    return JSON.parse(localStorage.getItem(offsetKey)) ?? {};
  } catch {
    return {};
  }
}

export function suggestedOffset(history) {
  const samples = Object.values(history).flat().filter(Number.isFinite);
  return samples.length >= 3 ? clamp(median(samples)) : null;
}

export function playOffset(settings, id) {
  const manual = settings.audioOffset ?? 0;
  if (!settings.autoOffset) return manual;
  return suggestedOffset({ [id]: readTiming()[id] }) ?? manual;
}

export function timingSample(objects, rate, applied) {
  const hits = objects.filter((o) => Number.isFinite(o.offset) && !o.spinner);
  if (hits.length < 20) return null;
  return clamp(applied + median(hits.map((o) => o.offset)) / rate);
}

export function recordTiming(id, objects, rate, applied) {
  const sample = timingSample(objects, rate, applied);
  if (sample == null) return;
  const history = readTiming();
  history[id] = [...(history[id] ?? []), sample].slice(-5);
  try {
    localStorage.setItem(offsetKey, JSON.stringify(history));
  } catch {
    // A full storage quota must not interrupt the results screen.
  }
}
