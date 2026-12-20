import { trailWidth } from "./skin-cursor.js";
// Reuse a small pool of dots and let the
// browser finish each fade without an animation loop while the mouse rests.
export function initCursorTrail(settings) {
  const desktop = matchMedia(
    "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
  );
  const layer = document.createElement("div");
  layer.setAttribute("aria-hidden", "true");
  layer.style.cssText =
    "position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:2147483647";
  const dots = Array.from({ length: 24 }, () => {
    const dot = document.createElement("div");
    dot.style.cssText =
      "position:absolute;left:-5px;top:-5px;width:10px;height:10px;border-radius:50%;" +
      "background:url('/btmc/cursortrail.png') center/contain no-repeat;opacity:0";
    layer.append(dot);
    return dot;
  });
  const field = document.querySelector("#field");
  let index = 0, last = -Infinity;
  document.addEventListener("pointermove", (event) => {
    if (
      !settings.motion ||
      !desktop.matches ||
      event.pointerType !== "mouse" ||
      (event.target === field && field.style.cursor === "none") ||
      event.timeStamp - last < 5
    ) return;
    last = event.timeStamp;
    // Modal dialogs occupy the browser's top layer, above the entire page.
    const host = event.target.closest("dialog[open]") || document.body;
    if (layer.parentNode !== host) host.append(layer);
    const scale = Math.min(innerWidth / 600, innerHeight / 470) * settings.cursorSize * trailWidth / 10;
    const position = `translate(${event.clientX}px, ${event.clientY}px)`;
    dots[index].animate([
      { transform: `${position} scale(${scale})`, opacity: 0.9 },
      { transform: `${position} scale(0)`, opacity: 0 },
    ], 100);
    index = (index + 1) % dots.length;
  }, { capture: true, passive: true });
}
