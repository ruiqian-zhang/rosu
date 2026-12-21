import { readFileSync } from "node:fs";
for (const id of ["insane","extra","extreme","endless"]) {
  const t = readFileSync(new URL(`../../src/assets/beatmaps/${id}.txt`, import.meta.url),"utf8");
  const lines = t.split(/\r?\n/); const i = lines.indexOf("[HitObjects]");
  const objs = lines.slice(i+1).filter(Boolean).map(l=>{const f=l.split(",");return {t:+f[2],type:+f[3],slider:(+f[3])&2,spin:(+f[3])&8}});
  const W=10000, counts=[]; for(const o of objs){const k=Math.floor(o.t/W);counts[k]=(counts[k]||0)+1}
  let best=0; counts.forEach((c,k)=>{if((c||0)>(counts[best]||0))best=k});
  console.log(id, "objects", objs.length, "sliders", objs.filter(o=>o.slider).length, "spinners", objs.filter(o=>o.spin).length, "end", (objs.at(-1).t/1000).toFixed(1)+"s", "densest 10s window", best*10+"-"+(best*10+10)+"s", counts[best], "objs");
  console.log("  per-10s:", counts.map(c=>c||0).join(" "));
}
