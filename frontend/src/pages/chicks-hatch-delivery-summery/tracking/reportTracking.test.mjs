import test from "node:test";
import assert from "node:assert/strict";
import {
  vehicleNumberKey,
  matchVehicle,
  todayDhakaRange,
} from "./reportTracking.js";

test("matches registration suffix across Finder and report prefixes", () => {
  const vehicle = { vehicleId: "one", vehicleNo: "DM-DA-12-6406" };
  assert.equal(matchVehicle([vehicle], "DMC 12-6406").vehicle, vehicle);
  assert.equal(vehicleNumberKey("ঢাকা ১২–৬৪০৬"), "12-6406");
  assert.equal(vehicleNumberKey("DM-DA-12-0461"), "12-0461");
  assert.equal(matchVehicle([vehicle], "DMC 12-6407").vehicle, null);
  assert.equal(vehicleNumberKey("112-6406"), "");
});
test("does not select a different vehicle on ambiguous or missing suffix", () => {
  const vehicles = [
    { vehicleNo: "DM-DA-12-6406" },
    { vehicleNo: "CTG-12-6406" },
  ];
  assert.deepEqual(matchVehicle(vehicles, "DMC 12-6406"), {
    vehicle: null,
    ambiguous: true,
  });
  assert.equal(matchVehicle(vehicles, "").vehicle, null);
});
test("today starts at Bangladesh midnight even on previous UTC date", () => {
  const range = todayDhakaRange(new Date("2026-09-26T19:30:00Z"));
  assert.equal(range.date, "2026-09-27");
  assert.equal(range.start_time, "2026-09-26 18:00:00");
  assert.equal(range.end_time, "2026-09-26 19:30:00");
});
