import test from "node:test";
import assert from "node:assert/strict";
import { suggestedOffset, timingSample } from "../src/audio/offset.js";

test("timing needs three qualifying plays and resists an outlier", () => {
  assert.equal(suggestedOffset({ a: [2, 4] }), null);
  assert.equal(suggestedOffset({ a: [2, 4], b: [120] }), 4);
  assert.equal(suggestedOffset({ a: [-5, -9, -3, -7] }), -6);
});

test("timing ignores misses and spinners and accounts for rate and prior offset", () => {
  const objects = Array.from({ length: 19 }, () => ({ offset: 30 }));
  objects.push({}, { spinner: true, offset: 10 });
  assert.equal(timingSample(objects, 1, 0), null);
  objects.push({ offset: -110 });
  assert.equal(timingSample(objects, 1.5, -5), 15);
  assert.equal(timingSample(objects, 0.75, 0), 40);
  assert.equal(timingSample(objects, 1, 190), 200);
});
