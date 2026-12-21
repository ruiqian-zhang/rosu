// Injected before the app loads. Records every animation frame while the
// gameplay HUD is visible: rAF timestamp, per-callback JS time and audio clock.
(() => {
  const raf = window.requestAnimationFrame.bind(window);
  const B = (window.__bench = { frames: [], names: {}, audio: null, started: 0, idle: [] });
  let cur = null; // frame currently being collected
  const recording = () => {
    const hud = document.getElementById("game-hud");
    return hud && !hud.hidden && document.getElementById("freedom")?.open;
  };
  window.requestAnimationFrame = function (cb) {
    return raf((ts) => {
      if (!cur || cur.ts !== ts) {
        if (cur && cur.rec) B.frames.push(cur);
        const a = B.audio;
        cur = { ts, js: 0, render: 0, other: 0, a: a ? a.currentTime * 1000 : -1, rec: recording(), n: 0 };
      }
      const t0 = performance.now();
      try {
        cb(ts);
      } finally {
        const d = performance.now() - t0;
        cur.js += d;
        cur.n++;
        const name = cb.name || "anon";
        B.names[name] = (B.names[name] || 0) + d;
        // Gameplay render is the callback that reads the field canvas each frame;
        // tag it by its source containing the break message text.
        if (cb.__isRender ?? (cb.__isRender = String(cb).includes("Break ·"))) {
          cur.render += d;
          // render() writes gameplay time / map end into the progress bar.
          cur.g = +document.getElementById("song-progress").value;
        }
        else cur.other += d;
      }
    });
  };
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    if (document.getElementById("freedom")?.open) B.audio = this;
    return play.call(this);
  };
  // Idle refresh estimate on demand.
  B.measureIdle = (ms = 1500) =>
    new Promise((res) => {
      const out = [];
      const end = performance.now() + ms;
      const step = (t) => {
        out.push(t);
        if (t < end) raf(step);
        else res(out);
      };
      raf(step);
    });
  B.env = () => {
    let gl = {};
    try {
      const c = document.createElement("canvas").getContext("webgl2") || document.createElement("canvas").getContext("webgl");
      const ext = c && c.getExtension("WEBGL_debug_renderer_info");
      gl = c ? { vendor: c.getParameter(ext ? ext.UNMASKED_VENDOR_WEBGL : c.VENDOR), renderer: c.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : c.RENDERER), webgl2: !!document.createElement("canvas").getContext("webgl2") } : { none: true };
    } catch (e) {
      gl = { error: String(e) };
    }
    return { ua: navigator.userAgent, w: innerWidth, h: innerHeight, dpr: devicePixelRatio, screen: [screen.width, screen.height], field: [document.getElementById("field")?.width, document.getElementById("field")?.height], gl, cores: navigator.hardwareConcurrency };
  };
  B.done = () => !document.getElementById("results")?.hidden || (B.audio && B.audio.ended);
  B.taken = 0;
  B.take = () => { const out = B.frames.slice(B.taken); B.taken = B.frames.length; return JSON.stringify(out); };
  B.dump = () => {
    if (cur && cur.rec) B.frames.push(cur), (cur = null);
    return { frames: B.frames, names: B.names };
  };
})();
