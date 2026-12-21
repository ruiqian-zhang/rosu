import { skinImage } from "./skin.js";

// Original texture sizes are in 768-high skin coordinates. Both renderers
// share the same centered hotspot, with no click expansion or rotation.
const unit = 470 / 768;
export const cursorWidth = 128 * unit;
export const trailWidth = 40 * unit;
export function drawCursor(ctx, point, size) {
  const width = cursorWidth * size;
  ctx.drawImage(skinImage("cursor@2x.png"), point.x - width/2, point.y - width/2, width, width);
}

export function desktopCursor(scale) {
  // Native cursor images are limited to 128px in Chromium. Crop the outer
  // transparent margin first, then cap only the largest desktop sizes.
  const width = Math.min(127, Math.ceil(cursorWidth * scale) | 1);
  const center = (width - 1) / 2;
  const image = document.createElement("canvas");
  image.width = image.height = width;
  drawCursor(image.getContext("2d"), { x: width/2, y: width/2 }, Math.min(scale, 3.2));
  return `url("${image.toDataURL()}") ${center} ${center}, auto`;
}

export function drawCursorTrail(ctx, trail, cursor, size) {
  const now = performance.now();
  const last = trail.at(-1);
  if (!last || now - last.at > 60 || Math.hypot(cursor.x - last.x, cursor.y - last.y) > 100) {
    trail.length = 0;
    trail.push({ x: cursor.x, y: cursor.y, at: now });
    return;
  }
  const dx = cursor.x - last.x, dy = cursor.y - last.y;
  const distance = Math.hypot(dx, dy);
  if (distance < size) last.at = now;
  else {
    const count = Math.min(12, Math.ceil(distance / Math.max(1.5, 5 * size)));
    for (let i = 1; i <= count; i++) {
      const t = i / count;
      trail.push({ x: last.x + dx * t, y: last.y + dy * t, at: last.at + (now - last.at) * t });
    }
  }
  while (trail.length > 32 || now - trail[0].at >= 100) trail.shift();
  const image = skinImage("cursortrail.png");
  for (let i = 0; i < trail.length - 1; i++) {
    const dot = trail[i];
    const life = 1 - (now - dot.at) / 100;
    const width = trailWidth * size * life;
    ctx.globalAlpha = life;
    ctx.drawImage(image, dot.x - width/2, dot.y - width/2, width, width);
  }
  ctx.globalAlpha = 1;
}
