import test from "node:test";
import assert from "node:assert/strict";
import { parseChart } from "../src/game/chart.js";
import { createRun } from "../src/game/judgement.js";

test("BTMC combo colours cycle and slider edges use their own samples", () => {
  const chart = parseChart(`[Difficulty]
HPDrainRate:5
CircleSize:4
OverallDifficulty:7
ApproachRate:9
SliderMultiplier:1
SliderTickRate:2
[TimingPoints]
0,500,4,1,0,60,1,0
1500,500,4,2,0,80,1,0
[HitObjects]
50,50,1000,6,0,L|150:50,2,100,2|4|8,0:0|0:0|3:1,0:0:0:0:
50,50,2200,5,0,0:0:0:0:
50,50,2400,5,0,0:0:0:0:
50,50,2600,5,0,0:0:0:0:`);
  assert.deepEqual(chart.objects.map(o => o.color), [0, 1, 2, 0]);
  assert.equal(chart.objects[0].tickInterval, 250);
  const sounds = [];
  const run = createRun(chart, true, sample => sounds.push(sample));
  for (const t of [1000, 1500, 2000]) run.update(t);
  assert.deepEqual(sounds, [
    { flags: 2, bank: 1, volume: 0.6 },
    { flags: 4, bank: 2, volume: 0.8 },
    { flags: 8, bank: 1, volume: 0.8 },
  ]);
  assert.equal(run.stats.combo, 1);
});
