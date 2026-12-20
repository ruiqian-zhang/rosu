const tau = Math.PI * 2;
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const mix = (a, b, t) => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
});

function arc([a, b, c]) {
  const u = b.x - a.x,
    v = b.y - a.y,
    w = c.x - a.x,
    z = c.y - a.y;
  const det = 2 * (u * z - v * w);
  if (!det) return [a, b, c];
  const x = a.x + ((u * u + v * v) * z - (w * w + z * z) * v) / det;
  const y = a.y + ((w * w + z * z) * u - (u * u + v * v) * w) / det;
  const start = Math.atan2(a.y - y, a.x - x);
  const angle = Math.atan2(c.y - y, c.x - x) - start;
  const span = det > 0 ? (angle + tau) % tau : (angle - tau) % tau;
  const r = Math.hypot(a.x - x, a.y - y);
  return Array.from({ length: 65 }, (_, i) => ({
    x: x + r * Math.cos(start + (span * i) / 64),
    y: y + r * Math.sin(start + (span * i) / 64),
  }));
}

function bezier(points) {
  if (points.length < 3) return points;
  return Array.from({ length: 49 }, (_, i) => {
    const p = points.slice();
    for (let k = p.length - 1; k > 0; k--)
      for (let j = 0; j < k; j++) p[j] = mix(p[j], p[j + 1], i / 48);
    return p[0];
  });
}

function sliderPath(start, description, length) {
  const [kind, ...pairs] = description.split("|");
  const control = [
    { x: start.x, y: start.y },
    ...pairs.map((pair) => {
      const [x, y] = pair.split(":").map(Number);
      return { x, y };
    }),
  ];
  let path = control;
  if (kind === "P" && control.length === 3) path = arc(control);
  if (kind === "B") {
    path = [];
    let first = 0;
    for (let i = 1; i <= control.length; i++) {
      if (i === control.length || !distance(control[i], control[i - 1])) {
        path.push(...bezier(control.slice(first, i)));
        first = i;
      }
    }
  }
  // Resample by distance so the ball travels at a uniform speed.
  const samples = [path[0]];
  let total = 0;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1],
      b = path[i],
      d = distance(a, b);
    if (!d) continue;
    const end = i === path.length - 1 ? length : Math.min(total + d, length);
    while (samples.length <= end)
      samples.push(mix(a, b, (samples.length - total) / d));
    total += d;
    if (total >= length) break;
  }
  return samples;
}

export function adjustedStats(cs, ar, od, hp, mods) {
  const scale = (value, hardFactor = 1.4) =>
    Math.min(10, value * (mods.easy ? 0.5 : mods.hard ? hardFactor : 1));
  return [scale(cs, 1.3), scale(ar), scale(od), scale(hp)];
}
export function parseChart(source, mods = {}) {
  const number = (key) =>
    Number(source.match(new RegExp("^" + key + ":([\\d.]+)", "m"))[1]);
  const lines = (section) =>
    source
      .split("[" + section + "]")[1]
      .split("[")[0]
      .trim()
      .split(/\r?\n/)
      .filter((line) => /^\d/.test(line));
  const timing = lines("TimingPoints").map((line) =>
    line.split(",").map(Number),
  );
  const speed = number("SliderMultiplier");
  const tickRate = Number(source.match(/^SliderTickRate:\s*([\d.]+)/m)?.[1]) || 1;
  let index = 0,
    beat = 0,
    velocity = 1,
    combo = 0,
    color = -1;
  const objects = lines("HitObjects").map((line) => {
    const parts = line.split(",");
    const [x, y, time, type] = parts.slice(0, 4).map(Number);
    while (index < timing.length && timing[index][0] <= time) {
      const duration = timing[index++][1];
      if (duration > 0) {
        beat = duration;
        velocity = 1;
      } else velocity = -100 / duration;
    }
    if (type & 4 || color < 0) {
      combo = 0;
      color = (color + 1) % 3;
    }
    const obj = { x, y, time, end: time, n: ++combo, color };
    if (type & 8) {
      obj.spinner = true;
      obj.end = Number(parts[5]);
    }
    if (type & 2) {
      const length = Number(parts[7]);
      obj.repeats = Number(parts[6]);
      obj.span = (length * beat) / (100 * speed * velocity);
      obj.tickInterval = beat / tickRate;
      obj.end = time + obj.span * obj.repeats;
      obj.path = sliderPath(obj, parts[5], length);
    }
    // Resolve the sample bank and volume once per edge, not on the hit frame.
    // Reversals can cross a timing point without changing the slider's speed.
    const sample = (parts[obj.path ? 10 : obj.spinner ? 6 : 5] || "").split(":").map(Number);
    const flags = obj.path ? parts[8]?.split("|") : null;
    const banks = obj.path ? parts[9]?.split("|") : null;
    let point = index - 1;
    obj.sounds = Array.from({ length: (obj.repeats || 0) + 1 }, (_, edge) => {
      const at = obj.path ? time + edge * obj.span : obj.end;
      while (timing[point + 1]?.[0] <= at) point++;
      const bank = banks?.[edge]?.split(":").map(Number) || sample;
      return {
        flags: Number(flags?.[edge] ?? (edge ? 0 : parts[4])),
        bank: bank[1] || bank[0] || timing[point]?.[3] || 1,
        volume: (sample[3] || timing[point]?.[5] || 100) / 100,
      };
    });
    if (mods.hard || mods.mirror) {
      for (const p of [obj, ...(obj.path || [])]) {
        if (mods.hard) p.y = 384 - p.y;
        if (mods.mirror) p.x = 512 - p.x;
      }
    }
    return obj;
  });
  objects.forEach((obj, i) => {
    obj.comboEnd = i === objects.length - 1 || objects[i + 1].n === 1;
  });
  const [cs, ar, od, hp] = adjustedStats(
    number("CircleSize"),
    number("ApproachRate"),
    number("OverallDifficulty"),
    number("HPDrainRate"),
    mods,
  );
  return {
    objects,
    breaks: source.includes("[Events]")
      ? lines("Events")
          .filter((line) => line.startsWith("2,"))
          .map((line) => line.split(",").slice(1, 3).map(Number))
      : [],
    hp,
    noFail: !!mods.nf,
    // Fingers cover more than a cursor: plays on a touch screen get circles
    // a quarter bigger, to see and to hit. Replays keep the flag in their mods.
    radius: (54.4 - 4.48 * cs) * (mods.touch ? 1.25 : 1),
    approach: 1200 - (ar < 5 ? 120 : 150) * (ar - 5),
    windows: [80 - 6 * od, 140 - 8 * od, 200 - 10 * od],
  };
}

export function ballAt(o, time) {
  const phase = Math.max(0, Math.min(o.repeats, (time - o.time) / o.span)) % 2;
  return o.path[Math.round((1 - Math.abs(phase - 1)) * (o.path.length - 1))];
}
