// node run-firefox.mjs <url> <difficulty> <out.json>
// Drives the installed Firefox over WebDriver BiDi with a throwaway profile.
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const dir = new URL(".", import.meta.url);
const [url, difficulty, out] = process.argv.slice(2);
const MAXMS = Number(process.env.MAXMS || 300000);
const probe = readFileSync(new URL("probe.js", dir), "utf8");
const flow = readFileSync(new URL("flow.js", dir), "utf8");
const profile = mkdtempSync(join(process.env.BENCH_TMP || tmpdir(), "ffbench-"));
const prefs = {
  "media.autoplay.default": 0,
  "media.autoplay.block-webaudio": false,
  "media.volume_scale": "0.0",
  "browser.shell.checkDefaultBrowser": false,
  "browser.aboutwelcome.enabled": false,
  "datareporting.policy.dataSubmissionEnabled": false,
  "toolkit.telemetry.reportingpolicy.firstRun": false,
  "browser.startup.homepage_override.mstone": "ignore",
  "browser.tabs.warnOnClose": false,
  "sidebar.revamp": false,
  "privacy.reduceTimerPrecision": false,
};
writeFileSync(join(profile, "user.js"), Object.entries(prefs).map(([k, v]) => `user_pref(${JSON.stringify(k)}, ${JSON.stringify(v)});`).join("\n"));
const port = 9333;
const ff = spawn("C:/Program Files/Mozilla Firefox/firefox.exe", ["--remote-debugging-port", String(port), "--remote-allow-system-access", "-profile", profile, "-no-remote", "--new-instance", "about:blank"], { stdio: "ignore", env: { ...process.env, MOZ_REMOTE_ALLOW_SYSTEM_ACCESS: "1" } });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
for (let i = 0; i < 60; i++) {
  try {
    ws = await new Promise((res, rej) => {
      const s = new WebSocket(`ws://127.0.0.1:${port}/session`);
      s.onopen = () => res(s);
      s.onerror = rej;
    });
    break;
  } catch {
    await sleep(500);
  }
}
if (!ws) throw new Error("could not connect to Firefox");
let id = 0;
const pending = new Map();
ws.onmessage = (m) => {
  const msg = JSON.parse(m.data);
  if (msg.id && pending.has(msg.id)) {
    const { res, rej } = pending.get(msg.id);
    pending.delete(msg.id);
    msg.type === "error" ? rej(new Error(msg.error + ": " + msg.message)) : res(msg.result);
  }
};
ws.onclose = () => { console.log("connection closed at", new Date().toISOString()); for (const { rej } of pending.values()) rej(new Error("connection closed")); pending.clear(); };
const send = (method, params = {}) =>
  new Promise((res, rej) => {
    const i = ++id;
    pending.set(i, { res, rej });
    ws.send(JSON.stringify({ id: i, method, params }));
  });
const session = await send("session.new", { capabilities: {} });
const version = session.capabilities.browserVersion;
const tree = await send("browsingContext.getTree", {});
const context = tree.contexts[0].context;
try {
  const { clientWindows } = await send("browser.getClientWindows");
  await send("browser.setClientWindowState", { clientWindow: clientWindows[0].clientWindow, state: "maximized" });
} catch (e) {
  console.log("maximize failed:", e.message);
}
await send("script.addPreloadScript", { functionDeclaration: `() => {${probe}}` });
await send("browsingContext.navigate", { context, url, wait: "complete" });
const evaluate = async (expression) => {
  const r = await send("script.evaluate", { expression, target: { context }, awaitPromise: true });
  if (r.type === "exception") throw new Error(r.exceptionDetails.text);
  return r.result.value;
};
await sleep(2500);
const idle = JSON.parse(await evaluate("window.__bench.measureIdle(2000).then(JSON.stringify)"));
await evaluate(`(${flow})(${JSON.stringify(difficulty)})`);
const env = JSON.parse(await evaluate("JSON.stringify(window.__bench.env())"));
console.log("started", version, env.w + "x" + env.h, "dpr", env.dpr);
const t0 = Date.now();
const frames = [];
let names = {}, interrupted = null;
try {
  while (Date.now() - t0 < MAXMS) {
    frames.push(...JSON.parse(await evaluate("window.__bench.take()")));
    if (await evaluate("window.__bench.done()")) break;
    await sleep(3000);
  }
  const rest = JSON.parse(await evaluate("JSON.stringify(window.__bench.dump())"));
  frames.push(...rest.frames.slice(frames.length));
  names = rest.names;
} catch (e) {
  interrupted = e.message + " after " + ((Date.now() - t0) / 1000).toFixed(0) + " s";
  console.log("interrupted:", interrupted);
}
const data = { frames, names, interrupted };
let support = null;
if (!interrupted) try {
  const t = await send("browsingContext.getTree", { "moz:scope": "chrome" });
  const r = await send("script.evaluate", { target: { context: t.contexts[0].context }, awaitPromise: false, expression: `(() => { const g = Cc["@mozilla.org/gfx/info;1"].getService(Ci.nsIGfxInfo);
    let features = null, log = null; try { features = g.getFeatures(); } catch {} try { log = g.getFeatureLog(); } catch {}
    return JSON.stringify({ compositor: window.windowUtils.layerManagerType, remote: window.windowUtils.layerManagerRemote, adapter: g.adapterDescription, driver: g.adapterDriverVersion, adapter2: g.adapterDescription2, d2d: g.D2DEnabled, features, log,
      prefs: Object.fromEntries(["layers.acceleration.disabled","gfx.webrender.software","gfx.canvas.accelerated","gfx.canvas.remote","privacy.reduceTimerPrecision","layout.frame_rate"].map(k => { try { const t = Services.prefs.getPrefType(k); return [k, t === 128 ? Services.prefs.getBoolPref(k) : t === 64 ? Services.prefs.getIntPref(k) : Services.prefs.getStringPref(k, "")]; } catch (e) { return [k, null]; } })) }); })()` });
  support = r.result?.value ? JSON.parse(r.result.value) : r;
} catch (e) {
  support = "unavailable: " + e.message;
}
writeFileSync(out, JSON.stringify({ browser: "firefox", version, difficulty, env, idle, support, ...data }));
console.log("frames", data.frames.length, "wrote", out);
try {
  await send("browser.close");
} catch {}
await sleep(1500);
ff.kill();
try {
  rmSync(profile, { recursive: true, force: true });
} catch {}
process.exit(0);
