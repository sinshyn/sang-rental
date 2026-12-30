import { test } from "node:test";
import assert from "node:assert/strict";
import { rentalStatus } from "../admin/sangrental-admin/lib/rental-status.ts";

test("phân loại theo hạn trả và mốc 24 giờ", () => {
  const now = Date.parse("2026-12-30T00:00:00Z");
  const day = 24 * 60 * 60 * 1000;
  assert.equal(rentalStatus(now - 1, now), "overdue");
  assert.equal(rentalStatus(now, now), "dueSoon");
  assert.equal(rentalStatus(now + day - 1, now), "dueSoon");
  assert.equal(rentalStatus(now + day, now), "renting");
  assert.equal(rentalStatus(now + day + 1, now), "renting");
});
