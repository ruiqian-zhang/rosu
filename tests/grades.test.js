import assert from "node:assert/strict";
import test from "node:test";
import { gradeFor, medalFor } from "../src/game/grades.js";
import { createRun } from "../src/game/judgement.js";

test("accuracy thresholds and full combo requirements", () => {
  for (const [accuracy, expected] of [
    [100, "SS"], [99.99, "S"], [95, "S"], [94.99, "A"],
    [90, "A"], [89.99, "B"], [80, "B"], [79.99, "C"],
    [70, "C"], [69.99, "D"], [0, "D"],
  ]) {
    assert.equal(gradeFor({ accuracy, maxCombo: 100 }, 100), expected, String(accuracy));
  }
  assert.equal(gradeFor({ accuracy: 99, maxCombo: 99 }, 100), "A");
  assert.equal(gradeFor({ accuracy: 99, maxCombo: 99, healthDepleted: true }, 100), "A");
});

test("legacy grades supply full combo evidence only when combo is missing", () => {
  assert.equal(gradeFor({ accuracy: 100 }, 100), "SS");
  assert.equal(gradeFor({ accuracy: 96 }, 100), "A");
  for (const grade of ["S", "SS"]) {
    assert.equal(gradeFor({ accuracy: 96, grade }, 100), "S");
    assert.equal(gradeFor({ accuracy: 96, grade, maxCombo: 99 }, 100), "A");
  }
});

test("only S and SS earn medals, with silver for gameplay mods", () => {
  for (const grade of ["S", "SS"]) {
    assert.equal(medalFor(grade), "gold");
    assert.equal(medalFor(grade, { watch: true, touch: true, speed: 1 }), "gold");
    for (const key of ["easy", "hard", "hidden", "mirror", "pitch", "nf"]) {
      assert.equal(medalFor(grade, { [key]: true }), "silver", key);
    }
    for (const speed of [0.75, 1.5]) assert.equal(medalFor(grade, { speed }), "silver");
  }
  for (const grade of ["A", "B", "C", "D", "F"]) {
    assert.equal(medalFor(grade), "");
    assert.equal(medalFor(grade, { nf: true }), "");
  }
});

test("No Fail remembers zero health through recovery and grades healthy clears normally", () => {
  const mods = { nf: true };
  for (const missOpening of [true, false]) {
    const objects = [0, 500, 1000, 1500, 2000].map(time => ({ time, end: time, x: 0, y: 0 }));
    const run = createRun({ objects, hp: 10, noFail: true, radius: 30, windows: [50, 90, 150] }, false);
    for (const circle of objects.slice(0, 4)) {
      if (!missOpening) run.tap(circle.time, circle);
      run.update(circle.time + 200, circle, false);
    }
    assert.equal(run.stats.health === 0, missOpening);
    run.tap(2000, objects[4]);
    assert.ok(run.stats.health > 0);
    assert.equal(run.stats.finished, true);
    assert.equal(run.stats.failed, false);
    assert.equal(run.stats.healthDepleted, missOpening);
    assert.equal(gradeFor({ ...run.stats, mods }, objects.length), missOpening ? "F" : "SS");
  }
});
