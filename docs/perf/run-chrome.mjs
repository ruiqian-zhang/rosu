// node run-chrome.mjs <url> <difficulty> <out.json> [channel]
import { chromium } from "playwright-core";
import { readFileSync, writeFileSync } from "node:fs";
const dir = new URL(".", import.meta.url);
const [url, difficulty, out, channel = "chrome"] = process.argv.slice(2);
const probe = readFileSync(new URL("probe.js", dir), "utf8");
const flow = readFileSync(new URL("flow.js", dir), "utf8");
const ctx = await chromium.launchPersistentContext("", {
  headless: false,
  channel,
  viewport: null,
  args: ["--start-maximized", "--mute-audio", "--autoplay-policy=no-user-gesture-required"],
});
const p = ctx.pages()[0] ?? (await ctx.newPage());
await p.addInitScript(probe);
await p.goto(url);
await p.waitForTimeout(2500);
const idle = await p.evaluate(() => window.__bench.measureIdle(2000));
await p.evaluate(`(${flow})(${JSON.stringify(difficulty)})`);
const env = await p.evaluate(() => window.__bench.env());
console.log("started", env.w + "x" + env.h, "dpr", env.dpr);
const t0 = Date.now();
while (!(await p.evaluate(() => window.__bench.done())) && Date.now() - t0 < Number(process.env.MAXMS || 300000)) await p.waitForTimeout(3000);
const data = await p.evaluate(() => window.__bench.dump());
let gpu = null;
try {
  const g = await ctx.newPage();
  await g.goto("chrome://gpu");
  await g.waitForTimeout(1500);
  gpu = (await g.evaluate(() => document.body.innerText)).slice(0, 6000);
} catch (e) {
  gpu = String(e);
}
writeFileSync(out, JSON.stringify({ browser: "chromium:" + channel, version: ctx.browser()?.version?.() ?? null, difficulty, env, idle, gpu, ...data }));
console.log("frames", data.frames.length, "wrote", out);
await ctx.close();
