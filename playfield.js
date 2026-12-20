import { ballAt } from "./chart.js";
import { skinImage } from "./skin.js";
import { drawCursor, drawCursorTrail } from "./skin-cursor.js";

const colors = ["#96e6ff", "#ff7db1", "#82ffa0"];
const clamp = (n) => Math.max(0, Math.min(1, n));
const ease = (n) => n * n * (3 - 2 * n);
const paths = new WeakMap();
const spins = new WeakMap();
const image = (name) => skinImage(name + "@2x.png");

// Keep the skin's transparent padding. All images use double-resolution
// pixels, and the nominal hit radius in the skin is 64 logical pixels.
function stamp(ctx, sprite, x, y, scale) {
  const w = sprite.width * scale / 2, h = sprite.height * scale / 2;
  ctx.drawImage(sprite, x - w / 2, y - h / 2, w, h);
}

// Tint the original grayscale face and ring only once. The overlay and
// digits stay white. One composite face keeps the approach fade uniform.
function tint(source, color, overlay) {
  const canvas = document.createElement("canvas");
  canvas.width = source.width;
  canvas.height = source.height;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.globalCompositeOperation = "multiply";
  ctx.drawImage(source, 0, 0);
  ctx.globalCompositeOperation = "destination-in";
  ctx.drawImage(source, 0, 0);
  if (overlay) {
    ctx.globalCompositeOperation = "source-over";
    stamp(ctx, overlay, canvas.width / 2, canvas.height / 2, 2);
  }
  return canvas;
}

let sprites;
export function createFieldSprites() {
  return sprites ??= {
    heads: colors.map(color => tint(image("hitcircle"), color, image("hitcircleoverlay"))),
    rings: colors.map(color => tint(image("approachcircle"), color)),
    digits: Array.from({ length: 10 }, (_, i) => image("default-" + i)),
    ball: image("sliderb"),
    followCircle: image("sliderfollowcircle"),
    arrow: image("reversearrow"),
    tick: image("sliderscorepoint"),
    // Only frames 24 through 40 have nontransparent pixels.
    points: Array.from({ length: 17 }, (_, i) => image("followpoint-" + (i + 24))),
    disc: image("spinner-circle"),
    meter: image("spinner-metre"),
    rpm: image("spinner-rpm"),
    clear: image("spinner-clear"),
    labels: { 0: image("hit0-0"), 50: image("hit50-0"), 100: image("hit100-0"), katu: image("hit100k-0") },
  };
}

// Draw every sprite and stroke style once, nearly transparent, so the GPU
// uploads textures and builds its pipelines during preparation instead of on
// the first hit, slider follow, judgement or spinner. Each is invisible and
// gone when the first gameplay frame clears the canvas.
export function warmField(ctx, art, r) {
  const scale = r / 64;
  const sprites = [
    ...art.heads, ...art.rings, ...art.digits, ...art.points, ...Object.values(art.labels),
    art.ball, art.followCircle, art.arrow, art.tick, art.disc, art.meter, art.rpm, art.clear,
    skinImage("cursor@2x.png"), skinImage("cursortrail.png"), skinImage("cursor-smoke.png"),
  ];
  ctx.save();
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const [i, alpha] of [0.004, 0.003].entries()) {
    ctx.globalAlpha = alpha;
    for (const sprite of sprites) stamp(ctx, sprite, 256, 192, scale * (1 + i));
    const path = new Path2D();
    path.moveTo(200, 192);
    path.lineTo(312, 192);
    for (const [width, color] of [[2 * r, "#969696"], [1.8 * r, "#0a0a0a"]]) {
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.stroke(path);
    }
    ctx.save();
    ctx.translate(256, 192);
    ctx.rotate(0.5);
    stamp(ctx, art.arrow, 0, 0, scale);
    ctx.beginPath();
    ctx.rect(-256, 0, 512, 192);
    ctx.clip();
    stamp(ctx, art.meter, 0, 0, 0.5);
    ctx.restore();
    ctx.fillStyle = "#fff";
    ctx.font = "600 15px Fredoka, sans-serif";
    ctx.fillText("0123456789", 256, 192);
  }
  ctx.restore();
}

function head(ctx, o, r, remaining, hidden, art) {
  const scale = r / 64;
  const color = o.color % colors.length;
  // The overlay's opaque rim sits 112 physical pixels from its center.
  stamp(ctx, art.heads[color], o.x, o.y, r / 56);
  const label = String(o.n);
  const advance = (art.digits[0].width / 2 - 18) * scale; // HitCircleOverlap
  let x = o.x - (label.length - 1) * advance / 2;
  for (const digit of label) {
    stamp(ctx, art.digits[digit], x, o.y, scale);
    x += advance;
  }
  if (!hidden && remaining > 0)
    stamp(ctx, art.rings[color], o.x, o.y, scale * (1 + remaining * 2.6));
}

function slider(ctx, o, time, r, cursor, hidden, art) {
  let path = paths.get(o.path);
  if (!path) {
    path = new Path2D();
    path.moveTo(o.x, o.y);
    for (const p of o.path) path.lineTo(p.x, p.y);
    paths.set(o.path, path);
  }
  const elapsed = time - o.time;
  const pass = Math.max(0, Math.floor(elapsed / o.span));
  const scale = r / 64;
  ctx.lineWidth = 2 * r;
  ctx.strokeStyle = "#969696";
  ctx.stroke(path);
  ctx.lineWidth = 1.8 * r;
  ctx.strokeStyle = "#0a0a0a";
  ctx.stroke(path);
  // Mark only the ticks still ahead on this pass, in either direction.
  if (o.tickInterval > 0) {
    for (let dt = o.tickInterval; dt < o.span - 10; dt += o.tickInterval) {
      const arrival = pass * o.span + (pass % 2 ? o.span - dt : dt);
      if (elapsed >= arrival) continue;
      const p = ballAt(o, o.time + dt);
      stamp(ctx, art.tick, p.x, p.y, scale);
    }
  }
  if (pass < o.repeats - 1) {
    const atStart = pass % 2;
    const end = atStart ? o : o.path.at(-1);
    const offset = Math.min(14, o.path.length - 1);
    const next = atStart ? o.path[offset] : o.path.at(-1 - offset);
    ctx.save();
    ctx.translate(end.x, end.y);
    ctx.rotate(Math.atan2(next.y - end.y, next.x - end.x));
    stamp(ctx, art.arrow, 0, 0, scale * (1 + 0.06 * Math.cos(elapsed / 65)));
    ctx.restore();
  }
  if (elapsed >= 0 && time <= o.end) {
    const p = ballAt(o, time);
    ctx.globalAlpha = hidden ? 0.78 : 1;
    if (o.started && cursor && Math.hypot(cursor.x - p.x, cursor.y - p.y) <= r * 2.4)
      stamp(ctx, art.followCircle, p.x, p.y, scale);
    stamp(ctx, art.ball, p.x, p.y, scale);
  }
}

function spinner(ctx, o, time, cursor, art) {
  // Visual rotation and RPM use cursor motion only; the simulation owns
  // completion and bonuses. Keep display state separate from replay data.
  let spin = spins.get(o);
  if (!spin) {
    spin = { time, angle: 0, rpm: 0 };
    spins.set(o, spin);
  }
  if (cursor && time >= o.time && time > spin.time) {
    const angle = Math.atan2(cursor.y - o.y, cursor.x - o.x);
    const dt = time - spin.time;
    const delta = angle - spin.angle;
    const radians = Math.abs(Math.atan2(Math.sin(delta), Math.cos(delta)));
    const rpm = dt > 100 ? 0 : radians * 30000 / (Math.PI * dt);
    spin.rpm += (rpm - spin.rpm) * (1 - Math.exp(-dt / 140));
    spin.angle = angle;
    spin.time = time;
  }
  const progress = clamp(o.progress || 0);
  ctx.save();
  ctx.translate(o.x, o.y);
  ctx.save();
  ctx.rotate(spin.angle);
  stamp(ctx, art.disc, 0, 0, 0.8);
  ctx.restore();
  if (progress) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(-256, 192 - progress * 384, 512, progress * 384);
    ctx.clip();
    stamp(ctx, art.meter, 0, 0, 0.5);
    ctx.restore();
  }
  if (progress >= 1) stamp(ctx, art.clear, 0, -91, 0.65);
  stamp(ctx, art.rpm, 0, 175, 0.54);
  ctx.fillStyle = "#fff";
  ctx.font = "600 15px Fredoka, sans-serif";
  ctx.fillText(Math.round(spin.rpm), 24, 156);
  ctx.restore();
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

function follow(ctx, a, b, r, time, approach, points) {
  if (b.n === 1 || a.spinner || b.spinner || b.time - a.end > 650) return;
  const p = objectPoint(a, a.end);
  const dx = b.x - p.x, dy = b.y - p.y;
  const length = Math.hypot(dx, dy) - 2 * r;
  if (length < 12) return;
  const count = Math.ceil(length / 64);
  const spacing = length / count;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(Math.atan2(dy, dx));
  ctx.globalAlpha = 1;
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const start = a.end + (b.time - a.end) * t - Math.min(approach, 260);
    const frame = Math.floor((time - start) * 60 / 1000);
    if (points[frame]) stamp(ctx, points[frame], r + (i + 0.5) * spacing, 0, spacing / 112);
  }
  ctx.restore();
}

export function drawField(
  ctx,
  chart,
  run,
  time,
  pointer,
  auto,
  hidden,
  art,
  cursorScale = 1,
  trail,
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
    if (!hidden && i < last) follow(ctx, o, objects[i + 1], r, time, approach, art.points);
    if (o.done) {
      // Autoplay reaches full progress on the exact frame of judgement.
      if (o.spinner && o.progress >= 1 && time < o.end + 300) {
        ctx.globalAlpha = clamp(1 - (time - o.end) / 300);
        stamp(ctx, art.clear, o.x, o.y - 91, 0.65);
      }
      continue;
    }
    const remaining = (o.time - time) / approach;
    const fade = ease(clamp((1 - remaining) / 0.4));
    const alpha =
      hidden && !o.spinner ? fade * clamp((remaining - 0.22) / 0.38) : fade;
    ctx.globalAlpha = alpha;
    if (o.spinner) spinner(ctx, o, time, cursor, art);
    else {
      if (o.path) slider(ctx, o, time, r, cursor, hidden, art);
      ctx.globalAlpha = alpha;
      if (!o.started && (!o.path || time <= o.time + chart.windows[2]))
        head(ctx, o, r, remaining, hidden, art);
    }
  }
  for (const f of feedback) {
    if (f.value === 300) continue; // The skin suppresses perfect judgements.
    const t = (time - f.time) / 440;
    if (t < 0 || t >= 1) continue;
    ctx.globalAlpha = 1 - t;
    const label = art.labels[f.katu ? "katu" : f.value];
    stamp(ctx, label, f.x, f.y - t * 22, r / 64);
  }
  ctx.globalAlpha = 1;
  if (cursor && Number.isFinite(cursor.x) && Number.isFinite(cursor.y)) {
    if (trail) drawCursorTrail(ctx, trail, cursor, cursorScale);
    drawCursor(ctx, cursor, cursorScale);
  } else if (trail) trail.length = 0;
  ctx.restore();
}
