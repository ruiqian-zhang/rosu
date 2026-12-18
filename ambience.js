// Positions follow the edges of the illustration, leaving room for both disc sizes.
const lights = [
  // x %, y %, hue, size in vmin, drift in vmin
  [12, 68, 37, 18, 4],
  [27, 78, 106, 14, -5],
  [40, 86, 347, 17, 4],
  [35, 16, 96, 11, -3],
  [69, 30, 36, 20, 5],
  [91, 16, 107, 14, -4],
  [83, 74, 44, 19, 3],
  [64, 88, 352, 12, -5],
];

export function initAmbience(settings) {
  const layer = document.createElement("div");
  layer.id = "ambience";
  layer.setAttribute("aria-hidden", "true");
  layer.style.cssText = `
    position: fixed; inset: 0; pointer-events: none; overflow: hidden;
    mix-blend-mode: screen;
    background:
      radial-gradient(ellipse at 84% 28%, #ffb35124, transparent 35%),
      radial-gradient(ellipse at 14% 76%, #ff66751a, transparent 32%);
  `;
  document.querySelector("#sky").after(layer);

  const animations = lights.map(([x, y, hue, size, drift], i) => {
    const glow = document.createElement("div");
    glow.style.cssText = `
      position: absolute; left: ${x}%; top: ${y}%;
      width: clamp(55px, ${size}vmin, 220px); aspect-ratio: 1;
      translate: -50% -50%;
      background: radial-gradient(closest-side,
        hsl(${hue} 100% 87%) 7%, hsl(${hue} 100% 68% / .83) 9%,
        hsl(${hue} 100% 61% / .42) 28%, hsl(${hue} 100% 57% / .12) 60%,
        transparent 100%);
    `;
    layer.append(glow);
    const duration = 8300 + i * 641;
    return glow.animate(
      [
        { transform: "translate(0, 4vmin) scale(.8)", opacity: 0 },
        { transform: `translate(${drift}vmin, 0) scale(1)`, opacity: 0.86 },
        { transform: "translate(0, -5vmin) scale(.7)", opacity: 0 },
      ],
      {
        duration,
        delay: -duration * ((i * 0.618 + 0.45) % 1),
        iterations: Infinity,
        direction: "alternate",
        easing: "ease-in-out",
      },
    );
  });

  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  function syncMotion() {
    for (const animation of animations) {
      if (settings.motion && !reduced.matches) animation.play();
      else animation.pause();
    }
  }
  syncMotion();
  reduced.addEventListener("change", syncMotion);
  document.addEventListener("change", (event) => {
    if (event.target.dataset.setting === "motion") syncMotion();
  });
}
