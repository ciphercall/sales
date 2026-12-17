import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { lookupArea } from "./localPlace.js";

const areas = JSON.parse(
  fs.readFileSync(
    new URL(
      "../../../../public/data/vehicle-areas/bangladesh.json",
      import.meta.url,
    ),
  ),
);

test("GPS coordinates resolve to Bangla administrative names", () => {
  assert.equal(lookupArea(areas, 24.521345, 90.1526066), "ঘাটাইল");
  assert.equal(lookupArea(areas, 23.7465, 90.376), "ধানমন্ডি");
  // Source incorrectly links the Gazipur Sripur polygon to Magura district.
  assert.equal(lookupArea(areas, 24.22, 90.41), "শ্রীপুর");
  assert.equal(lookupArea(areas, 0, 0), null);
  assert.equal(lookupArea(areas, NaN, 90), null);
});

test("holes and disjoint polygons do not resolve to a nearby area's name", () => {
  const square = (a, b) => [
    [a, a],
    [b, a],
    [b, b],
    [a, b],
    [a, a],
  ];
  const fixture = [
    {
      bn: "এলাকা",
      bounds: [0, 0, 10, 10],
      polygons: [[square(0, 4), square(1, 2)], [square(8, 10)]],
    },
  ];
  assert.equal(lookupArea(fixture, 3, 3), "এলাকা");
  assert.equal(lookupArea(fixture, 9, 9), "এলাকা");
  assert.equal(lookupArea(fixture, 1.5, 1.5), null);
  assert.equal(lookupArea(fixture, 6, 6), null);
});
