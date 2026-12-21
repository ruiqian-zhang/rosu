import assert from "node:assert/strict";
import test from "node:test";
import { createRun } from "../src/game/judgement.js";

// A circle, a spinner from 1 s to 4 s, and a circle at 6 s. Nothing is
// tapped, so health only moves by passive drain until the spinner ends.
function chart(breaks) {
  return {
    objects: [
      { time: 0, x: 100, y: 100 },
      { time: 1000, end: 4000, spinner: true, x: 256, y: 192 },
      { time: 6000, x: 300, y: 200 },
    ],
    breaks,
    hp: 5,
    noFail: true,
    radius: 30,
    windows: [50, 90, 150],
  };
}

test("HP keeps draining while a spinner is up, as in osu!lazer", () => {
  const run = createRun(chart(), false);
  const { stats } = run;
  // Start below full so drain isn't hidden by the 100 cap.
  stats.health = 80;
  run.update(1000);
  const beforeSpinner = stats.health;
  run.update(3999);
  assert.ok(Math.abs(beforeSpinner - stats.health - (2999 * 6) / 1000) < 1e-9,
    "drains at the usual rate during the spinner");
});

test("breaks still pause passive HP drain, also when overlapping a spinner", () => {
  const map = chart([[3500, 5000]]);
  const run = createRun(map, false);
  const { stats } = run;
  stats.health = 80;
  run.update(3500);
  const beforeBreak = stats.health;
  run.update(3999);
  assert.equal(stats.health, beforeBreak, "no drain inside the break");
  run.update(4000); // the untouched spinner is judged a miss here
  const afterJudgement = stats.health;
  assert.ok(afterJudgement < beforeBreak, "the spinner's miss still costs HP");
  run.update(5800);
  assert.ok(Math.abs(afterJudgement - stats.health - ((5800 - 5000) * 6) / 1000) < 1e-9,
    "drains again after the break");
  assert.deepEqual(map.breaks, [[3500, 5000]], "breaks are not modified");
});

test("Autoplay and slower updates agree on drain across a spinner", () => {
  const steps = (step) => {
    const run = createRun(chart(), true);
    run.stats.health = 80;
    for (let t = 0; t <= 5800; t += step) run.update(t, { x: 0, y: 0 }, true);
    run.update(5800, { x: 0, y: 0 }, true);
    return run.stats.health;
  };
  assert.ok(Math.abs(steps(16) - steps(250)) < 1e-9);
});
