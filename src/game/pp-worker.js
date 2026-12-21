// Performance points for the results screen, from rosu-pp-js 4.0.1 (the
// same library that supplies the star ratings at build time). The package
// is a Node build of a wasm-bindgen module: run its glue with the few Node
// built-ins it asks for, here in a worker, where browsers allow compiling a
// module this size synchronously. Loaded only once a results screen opens.
import glue from "../../node_modules/rosu-pp-js/rosu_pp_js.js?raw";
import wasmUrl from "../../node_modules/rosu-pp-js/rosu_pp_js_bg.wasm?url";

let rosu;
async function load() {
  const bytes = new Uint8Array(await (await fetch(wasmUrl)).arrayBuffer());
  const module = { exports: {} };
  const builtins = {
    util: { TextDecoder, TextEncoder, inspect: { custom: Symbol("inspect") } },
    path: { join: () => "" },
    fs: { readFileSync: () => bytes },
  };
  new Function("module", "exports", "require", "__dirname", glue)(
    module, module.exports, (name) => builtins[name], "");
  return module.exports;
}

const maps = new Map();
self.onmessage = async ({ data }) => {
  const { id, source, mods, counts, combo, objects } = data;
  try {
    rosu ??= await load();
    let map = maps.get(source);
    if (!map) {
      map = new rosu.Beatmap(source);
      maps.set(source, map);
    }
    const attributes = new rosu.Difficulty({ mods, lazer: true }).calculate(map);
    const max = new rosu.Performance({ mods, lazer: true }).calculate(attributes);
    // Slider ticks aren't judged yet, so the run's combo is out of one per
    // object. Scale it to the map's full combo, which includes them.
    const scaled = objects ? Math.round((combo / objects) * attributes.maxCombo) : combo;
    const play = new rosu.Performance({
      mods,
      lazer: true,
      n300: counts[300],
      n100: counts[100],
      n50: counts[50],
      misses: counts[0],
      combo: scaled,
    }).calculate(attributes);
    self.postMessage({ id, pp: play.pp, max: max.pp });
  } catch (error) {
    self.postMessage({ id, error: String(error?.message ?? error) });
  }
};
