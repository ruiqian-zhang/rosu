import { ballAt } from "./chart.js";

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const coverageGrade = (fraction) =>
  fraction >= 0.9 ? 300 : fraction >= 0.55 ? 100 : fraction >= 0.15 ? 50 : 0;

export function createRun(chart, auto, hitSound = () => {}) {
  const { objects, windows, radius } = chart;
  const stats = {
    health: 100,
    healthDepleted: false,
    failed: false,
    score: 0,
    combo: 0,
    maxCombo: 0,
    accuracy: 100,
    counts: { 300: 0, 100: 0, 50: 0, 0: 0 },
    finished: objects.length === 0,
  };
  const feedback = [];
  let first = 0,
    judged = 0,
    points = 0;
  let previous;
  const hp = chart.hp ?? 5;
  const drainPerSecond = 2 + hp * 0.8;
  let lastDrain = objects[0]?.time ?? 0;
  // Passive drain pauses only during breaks (merged so overlapping spans
  // aren't subtracted twice). As in osu!lazer, it keeps going through
  // spinners (DrainingHealthProcessor's no-drain periods are breaks only).
  const rests = (chart.breaks ?? [])
    .map(([start, end]) => [start, end])
    .sort((a, b) => a[0] - b[0])
    .reduce((merged, [start, end]) => {
      const last = merged.at(-1);
      if (last && start <= last[1]) last[1] = Math.max(last[1], end);
      else merged.push([start, end]);
      return merged;
    }, []);

  function changeHealth(amount) {
    stats.health = Math.max(0, Math.min(100, stats.health + amount));
    if (!stats.health) {
      stats.healthDepleted = true;
      if (!chart.noFail) {
        stats.failed = true;
        stats.finished = true;
      }
    }
  }

  // Use song time so pauses, speed mods and replays follow the same clock.
  function drain(time) {
    if (time <= lastDrain) return;
    let elapsed = time - lastDrain;
    for (const [start, end] of rests) {
      elapsed -= Math.max(0, Math.min(time, end) - Math.max(lastDrain, start));
    }
    lastDrain = time;
    changeHealth(-elapsed * drainPerSecond / 1000);
  }

  let cleanCombo = true;
  function judge(o, value, time) {
    o.done = true;
    o.grade = value;
    stats.counts[value]++;
    changeHealth(value === 300 ? 5 : value === 100 ? 2 : value === 50 ? -2 : -(8 + 2 * hp));
    stats.score += Math.round(value * (1 + stats.combo / 25));
    stats.combo = value ? stats.combo + 1 : 0;
    stats.maxCombo = Math.max(stats.maxCombo, stats.combo);
    points += value;
    stats.accuracy = (100 * points) / (300 * ++judged);
    stats.finished = stats.failed || judged === objects.length;
    const { x, y } = o.path && o.started ? ballAt(o, o.end) : o;
    if (o.n === 1) cleanCombo = true;
    if (value < 100) cleanCombo = false;
    const katu = value === 100 && o.comboEnd && cleanCombo;
    feedback.push({ x, y, value, time, katu });
    if (value) hitSound(o.sounds?.[o.repeats || 0]);
  }

  function startSlider(o, time, pointer, grade) {
    o.started = true;
    o.head = grade;
    o.followed = 0;
    o.nextRepeat = 1;
    o.last = { time, x: pointer.x, y: pointer.y, held: true };
    hitSound(o.sounds?.[0]);
  }

  function tap(time, pointer) {
    if (auto || !pointer || stats.finished) return;
    drain(time);
    if (stats.failed) return;
    for (let i = first; i < objects.length; i++) {
      const o = objects[i];
      if (o.time > time + windows[2]) break;
      if (o.done || o.spinner || o.started) continue;
      const error = Math.abs(time - o.time);
      if (error > windows[2] || distance(pointer, o) > radius) continue;
      const grade = error <= windows[0] ? 300 : error <= windows[1] ? 100 : 50;
      o.offset = time - o.time;
      if (o.path) startSlider(o, time, pointer, grade);
      else judge(o, grade, time);
      return;
    }
  }

  function follow(o, now) {
    const last = o.last;
    const start = Math.max(last.time, o.time);
    const stop = Math.min(now.time, o.end);
    // Sample in map time so a slow frame can't skip an entire reversal.
    if (last.held && stop > start) {
      for (let t = start; t < stop; t += 12) {
        const dt = Math.min(12, stop - t);
        const middle = t + dt / 2;
        const f = (middle - last.time) / (now.time - last.time);
        const x = last.x + (now.x - last.x) * f;
        const y = last.y + (now.y - last.y) * f;
        if (distance({ x, y }, ballAt(o, middle)) <= 2.4 * radius)
          o.followed += dt;
      }
    }
    o.last = now;
  }

  function spin(o, now) {
    const duration = o.end - o.time;
    if (auto) o.progress = Math.min(1, (now.time - o.time) / duration);
    else {
      o.progress ??= 0;
      if (
        previous?.held &&
        now.held &&
        previous.time >= o.time &&
        distance(previous, o) >= 15 &&
        distance(now, o) >= 15
      ) {
        const delta =
          Math.atan2(now.y - o.y, now.x - o.x) -
          Math.atan2(previous.y - o.y, previous.x - o.x);
        const radians = Math.abs(Math.atan2(Math.sin(delta), Math.cos(delta)));
        const turns = Math.max(1, duration / 500);
        const progress = o.progress + radians / (2 * Math.PI * turns);
        o.progress = Math.min(1, progress);
        // Each full extra turn earns a sound, without changing the grade.
        if (progress > 1 && now.time <= o.end) {
          o.extraTurns = (o.extraTurns || 0) + (progress - 1) * turns;
          if (o.extraTurns >= 1) {
            o.extraTurns--;
            hitSound({ bonus: true });
          }
        }
      }
    }
    if (now.time >= o.end) judge(o, coverageGrade(o.progress), o.end);
  }

  function update(time, pointer, held) {
    if (stats.finished) return;
    drain(time);
    if (stats.failed) return;
    const now = {
      time,
      x: pointer?.x,
      y: pointer?.y,
      held: !!pointer && !!held,
    };
    for (let i = first; i < objects.length && !stats.failed; i++) {
      const o = objects[i];
      if (o.time > time) break;
      if (o.done) continue;
      if (o.spinner) {
        spin(o, now);
        continue;
      }
      if (!o.started) {
        if (auto) {
          if (!o.path) {
            judge(o, 300, o.time);
            continue;
          }
          startSlider(o, o.time, o, 300);
        } else {
          if (time > o.time + windows[2]) judge(o, 0, o.time + windows[2]);
          continue;
        }
      }
      if (!auto) follow(o, now);
      while (
        o.nextRepeat < o.repeats &&
        time >= o.time + o.span * o.nextRepeat
      ) {
        const at = o.time + o.span * o.nextRepeat++;
        if (auto || (now.held && distance(now, ballAt(o, at)) <= 2.4 * radius))
          hitSound(o.sounds?.[o.nextRepeat - 1]);
      }
      if (time >= o.end) {
        const grade = auto ? 300 : coverageGrade(o.followed / (o.end - o.time));
        judge(o, Math.min(o.head, grade), o.end);
      }
    }
    while (objects[first]?.done) first++;
    previous = now;
    while (feedback.length && time - feedback[0].time > 1000) feedback.shift();
  }

  return { update, tap, stats, feedback, objects };
}
