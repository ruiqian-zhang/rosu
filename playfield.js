import { ballAt } from "./chart.js";

// Every bundled chart cycles through these four combo colors.
const colors = ["#84c1ff", "#c0ee64", "#ffb164", "#fce18f"];
const tau = 2 * Math.PI;
const clamp = (n) => Math.max(0, Math.min(1, n));
const ease = (n) => n * n * (3 - 2 * n);
const paths = new WeakMap();

function circle(ctx, p, r, color, width = 0, fraction = 1) {
  if (fraction <= 0) return;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, -Math.PI / 2, tau * fraction - Math.PI / 2);
  if (width) {
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  } else {
    ctx.fillStyle = color;
    ctx.fill();
  }
}

function text(ctx, p, label, size, fill, outline = "#171325cc") {
  ctx.font = `600 ${size}px Fredoka, sans-serif`;
  ctx.strokeStyle = outline;
  ctx.lineWidth = size * 0.13;
  ctx.strokeText(label, p.x, p.y);
  ctx.fillStyle = fill;
  ctx.fillText(label, p.x, p.y);
}

// Cache fixed artwork at the field's pixel density during preparation.
export function createFieldSprites(scale, radius) {
  function sprite(width, height, draw) {
    const image = document.createElement("canvas");
    image.width = Math.ceil(width * scale);
    image.height = Math.ceil(height * scale);
    const ctx = image.getContext("2d");
    ctx.scale(image.width / width, image.height / height);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    draw(ctx, { x: width / 2, y: height / 2 });
    return (target, x, y) =>
      target.drawImage(image, x - width / 2, y - height / 2, width, height);
  }
  // Blending each layer separately makes a fading circle almost opaque
  // immediately. Composite once so the entire face follows the same fade.
  const side = 2 * (radius + 3);
  const heads = colors.map(color =>
    sprite(side, side, (ctx, p) => face(ctx, p, radius, color)),
  );
  const labels = {};
  for (const [value, color] of [
    [0, "#ff5384"], [50, "#ffe675"], [100, "#83f9aa"], [300, "#78ecff"],
  ]) {
    const size = value === 300 ? 14 : 21;
    const draw = sprite(size * 4, size * 2, (ctx, p) =>
      text(ctx, p, value ? String(value) : "MISS", size, color),
    );
    labels[value] = { draw, color };
  }
  return { heads, labels };
}

function face(ctx, o, r, color) {
  const fill = ctx.createLinearGradient(0, o.y - r, 0, o.y + r);
  fill.addColorStop(0, color);
  fill.addColorStop(1, "#282341");
  circle(ctx, o, r + 1.4, "#14101ecc");
  circle(ctx, o, r, fill);
  circle(ctx, o, r * 0.84, "#1b143663");
  circle(ctx, o, r - 1.5, "white", 3);
}

function head(ctx, o, r, color, remaining, hidden, heads) {
  heads[o.color](ctx, o.x, o.y);
  text(ctx, o, String(o.n), r * (o.n > 99 ? 0.8 : 1.02), "white");
  if (!hidden && remaining > 0) {
    const approach = r * (1 + remaining * 2.6);
    circle(ctx, o, approach, "#10101d66", 3.6);
    circle(ctx, o, approach, color, 2);
  }
}

function slider(ctx, o, time, r, color, cursor, alpha, hidden) {
  let path = paths.get(o.path);
  if (!path) {
    path = new Path2D();
    path.moveTo(o.x, o.y);
    for (const p of o.path) path.lineTo(p.x, p.y);
    paths.set(o.path, path);
  }
  const elapsed = time - o.time;
  const pass = Math.max(0, Math.floor(elapsed / o.span));
  const tail = o.path.at(-1);
  ctx.globalAlpha = alpha;
  for (const [width, shade] of [
    [2 * r + 2, "#0d0b19cc"],
    [2 * r, "#fffc"],
    [2 * r - 5, "#201d31ed"],
    [2 * r - 10, color + "22"],
  ]) {
    ctx.lineWidth = width;
    ctx.strokeStyle = shade;
    ctx.stroke(path);
  }
  circle(ctx, tail, r - 6, color + "80", 1.6);
  if (pass < o.repeats - 1) {
    const atStart = pass % 2;
    const end = atStart ? o : tail;
    const offset = Math.min(14, o.path.length - 1);
    const next = atStart ? o.path[offset] : o.path.at(-1 - offset);
    ctx.save();
    ctx.translate(end.x, end.y);
    ctx.rotate(Math.atan2(next.y - end.y, next.x - end.x));
    const s = r * (0.36 + 0.035 * Math.cos(elapsed / 65));
    ctx.strokeStyle = "white";
    ctx.lineWidth = r * 0.2;
    ctx.beginPath();
    ctx.moveTo(-s / 2, -s);
    ctx.lineTo(s / 2, 0);
    ctx.lineTo(-s / 2, s);
    ctx.stroke();
    ctx.restore();
  }
  if (elapsed >= 0 && time <= o.end) {
    const p = ballAt(o, time);
    // A moving ball is still a tracking cue after the Hidden head fades.
    ctx.globalAlpha = hidden ? 0.78 : 1;
    if (
      o.started &&
      cursor &&
      Math.hypot(cursor.x - p.x, cursor.y - p.y) <= r * 2.4
    ) {
      circle(ctx, p, r * 1.6, color + "27");
      circle(ctx, p, r * 1.6, "#ffffffb0", 1.8);
    }
    circle(ctx, p, r * 0.76, color);
    circle(ctx, p, r * 0.76, "#fff", 2.8);
    circle(ctx, p, r * 0.48, "#22183388");
  }
}

function spinner(ctx, o, time, color) {
  const remaining = clamp((o.end - time) / (o.end - o.time));
  const progress = clamp(o.progress || 0);
  circle(ctx, o, 132, "#151026cc");
  circle(ctx, o, 132, "#fff6", 1.5);
  circle(ctx, o, 121, "#fff2", 7);
  circle(ctx, o, 121, color, 7, progress);
  circle(ctx, o, 48 + remaining * 60, "#fff9", 2);
  for (let i = 0; i < 24; i++) {
    const a = (time - o.time) / 300 + (tau * i) / 24;
    circle(
      ctx,
      { x: o.x + 84 * Math.cos(a), y: o.y + 84 * Math.sin(a) },
      i % 6 ? 1.6 : 4,
      color,
    );
  }
  text(
    ctx,
    { x: o.x, y: o.y - 13 },
    progress >= 1 ? "CLEAR" : "SPIN",
    19,
    color,
  );
  text(
    ctx,
    { x: o.x, y: o.y + 12 },
    Math.floor(progress * 100) + "%",
    23,
    "white",
  );
}

function objectPoint(o, time) {
  if (o.path) return ballAt(o, time);
  if (!o.spinner) return o;
  const angle = (time - o.time) * 0.022;
  return { x: o.x + 84 * Math.cos(angle), y: o.y + 84 * Math.sin(angle) };
}

// Interpolate only in the gap between objects, never across a slider.
function autoPoint(objects, index, time) {
  while (index >= 0 && objects[index].time > time) index--;
  const before = objects[index],
    after = objects[index + 1];
  if (before && time <= before.end) return objectPoint(before, time);
  const p = before ? objectPoint(before, before.end) : { x: 256, y: 192 };
  if (!after) return p;
  const q = objectPoint(after, after.time);
  const start = Math.max(before?.end ?? 0, after.time - 230);
  const t = ease(clamp((time - start) / Math.max(1, after.time - start)));
  return { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t };
}

function follow(ctx, a, b, r, time, approach) {
  if (!b || b.n === 1 || a.spinner || b.spinner || b.time - a.end > 650) return;
  const p = objectPoint(a, a.end);
  const dx = b.x - p.x,
    dy = b.y - p.y;
  const count = Math.floor((Math.hypot(dx, dy) - 2 * r) / 14);
  const alpha =
    clamp((time + approach - b.time) / 150) * clamp((a.end + 80 - time) / 130);
  if (count < 1 || !alpha) return;
  ctx.globalAlpha = alpha * 0.7;
  for (let i = 0; i < count; i++) {
    const t = (r + 7 * (2 * i + 1)) / (2 * r + 14 * count);
    const dot = { x: p.x + dx * t, y: p.y + dy * t };
    circle(ctx, dot, 2, "white");
  }
}

export function drawField(
  ctx,
  chart,
  run,
  time,
  pointer,
  auto,
  hidden,
  { heads, labels },
) {
  const { objects, feedback } = run;
  const { radius: r, approach } = chart;
  let lo = 0,
    hi = objects.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (objects[mid].time <= time + approach) lo = mid + 1;
    else hi = mid;
  }
  const last = lo - 1;
  const cursor = auto ? autoPoint(objects, last, time) : pointer;
  ctx.save();
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  // Paint earlier notes last so stacked heads remain legible.
  for (let i = last; i >= 0; i--) {
    const o = objects[i];
    if (o.end < time - 400) break;
    if (o.done) continue;
    const remaining = (o.time - time) / approach;
    const fade = ease(clamp((1 - remaining) / 0.4));
    const alpha =
      hidden && !o.spinner ? fade * clamp((remaining - 0.22) / 0.38) : fade;
    const color = colors[o.color];
    if (!hidden && i < last) follow(ctx, o, objects[i + 1], r, time, approach);
    ctx.globalAlpha = alpha;
    if (o.spinner) spinner(ctx, o, time, color);
    else {
      if (o.path) slider(ctx, o, time, r, color, cursor, alpha, hidden);
      ctx.globalAlpha = alpha;
      if (!o.started && (!o.path || time <= o.time + chart.windows[2]))
        head(ctx, o, r, color, remaining, hidden, heads);
    }
  }
  for (const f of feedback) {
    const t = (time - f.time) / (f.value === 300 ? 230 : 440);
    if (t < 0 || t >= 1) continue;
    ctx.globalAlpha = 1 - t;
    const { draw, color } = labels[f.value];
    if (f.value) circle(ctx, f, r * (1 + 0.6 * t), color, 2 * (1 - t));
    draw(ctx, f.x, f.y - t * 22);
  }
  ctx.globalAlpha = 1;
  if (cursor && Number.isFinite(cursor.x) && Number.isFinite(cursor.y)) {
    if (auto)
      for (let i = 8; i > 0; i--)
        circle(
          ctx,
          autoPoint(objects, last, time - i * 6),
          6 - i * 0.5,
          "#ffdf7140",
        );
    circle(ctx, cursor, 10, "#ffdb4944");
    circle(ctx, cursor, 6.4, "#20122a");
    circle(ctx, cursor, 5.4, "#ffcd39");
    circle(ctx, cursor, 2.8, "white");
  }
  ctx.restore();
}
