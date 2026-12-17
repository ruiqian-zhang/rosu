// Only expose the public osu!standard global rank.
let cached, pending;
let nextCheck = 0;
async function readRanks() {
  const response = await fetch("https://osu.ppy.sh/users/14953174/osu", {
    signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) throw new Error("Profile unavailable");
  const html = await response.text();
  for (const [, encoded] of html.matchAll(/data-initial-data="([^"]+)"/g)) {
    if (!encoded.includes("global_rank")) continue;
    const { user, current_mode } = JSON.parse(
      encoded.replaceAll("&quot;", '"').replaceAll("&amp;", "&"),
    );
    if (user?.id !== 14953174 || current_mode !== "osu") continue;
    const { global_rank: global } = user.statistics;
    if (global === null || Number.isInteger(global)) return { global };
  }
  throw new Error("Missing profile ranks");
}

export default async function ranks(_request, response) {
  if (Date.now() >= nextCheck) {
    pending ??= readRanks()
      .then((data) => {
        cached = data;
        nextCheck = Date.now() + 300000;
      })
      .catch(() => {
        nextCheck = Date.now() + 60000;
      })
      .finally(() => {
        pending = null;
      });
    await pending;
  }
  response.setHeader("Content-Type", "application/json");
  response.setHeader("Cache-Control", "no-store");
  response.statusCode = cached ? 200 : 503;
  response.end(JSON.stringify(cached ?? {}));
}
