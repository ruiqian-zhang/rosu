// Runs in the page. Opens the selector and starts Autoplay on the given difficulty.
// The argument is "Difficulty" (circles!) or "Set|Difficulty", e.g. "FREEDOM DiVE|Insane".
async (choice) => {
  const sets = { "circles!": "Affirmation", "FREEDOM DiVE": "FrenZ396" };
  const [set, difficulty] = choice.includes("|") ? choice.split("|") : ["circles!", choice];
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const until = async (fn, ms = 10000) => {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      const v = fn();
      if (v) return v;
      await wait(100);
    }
    throw new Error("timeout waiting");
  };
  const byText = (sel, text) => [...document.querySelectorAll(sel)].find((e) => e.textContent.replace(/\s+/g, " ").includes(text));
  // The intro screen may need its own click before the circle reveals the tiles.
  const visible = (e) => e && e.offsetParent && e.getClientRects().length;
  for (let i = 0; i < 4 && !visible(byText(".tile", "play")); i++) {
    (document.querySelector("#disc") || document.body).click();
    await wait(900);
  }
  (await until(() => visible(byText(".tile", "play")) && byText(".tile", "play"))).click();
  await wait(1500);
  (await until(() => byText("#projects button", set))).click();
  await wait(1200);
  (await until(() => byText("#projects button", difficulty + " mapped by " + sets[set]))).click();
  await wait(1200);
  const watch = await until(() => {
    const w = document.querySelector("#watch-chart");
    return w && !w.hidden && w;
  });
  watch.click();
  await until(() => window.__bench.frames.length > 30, 20000);
  return true;
}
