import { test } from "node:test";
import assert from "node:assert/strict";
import { loadOverdueVehicles } from "../admin/sangrental-admin/app/(admin)/vehicle-tracking/overdue-vehicles.ts";

test("xác định xe quá hạn qua các trang theo giờ API", async () => {
  const pages = [
    { nowUtc: "2026-12-30T12:00:00Z", hasNext: true, items: [{ physicalVehicleId: "ABC", returnUtc: "2026-12-30T11:59:59Z" }, { physicalVehicleId: "B", returnUtc: "2026-12-30T12:00:00Z" }] },
    { nowUtc: "2026-12-30T12:00:00Z", hasNext: false, items: [{ physicalVehicleId: "C", returnUtc: "2026-12-30T19:01:00+07:00" }] },
  ];
  assert.deepEqual([...await loadOverdueVehicles(async page => pages[page - 1])], ["abc"]);
});

test("báo lỗi khi không thể xác định hạn trả", async () => {
  await assert.rejects(loadOverdueVehicles(async () => ({ nowUtc: "không hợp lệ", hasNext: false, items: [] })), /Invalid server time/);
  await assert.rejects(loadOverdueVehicles(async () => { throw new Error("403"); }), /403/);
});
