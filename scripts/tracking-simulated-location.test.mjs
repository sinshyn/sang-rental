import { test } from "node:test";
import assert from "node:assert/strict";
import { simulatedLocation } from "../admin/sangrental-admin/app/(admin)/vehicle-tracking/simulated-location.ts";

test("vị trí mô phỏng ổn định và nằm trong các vùng đất liền đã chọn", () => {
  const centers = [[16.0544, 108.195], [16.045, 108.185], [16.035, 108.195], [16.065, 108.185], [16.022, 108.19], [16.05, 108.175]];
  for (let i = 0; i < 1000; i++) {
    const id = `vehicle-${i}`;
    const position = simulatedLocation(id);
    assert.deepEqual(position, simulatedLocation(id));
    assert.ok(centers.some(([lat, lng]) => Math.abs(position[0] - lat) <= 0.001001 && Math.abs(position[1] - lng) <= 0.001001));
  }
});
