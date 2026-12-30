import { test } from "node:test";
import assert from "node:assert/strict";
import { returnConfirmation } from "../admin/sangrental-admin/lib/booking-return.ts";

test("warns when a return is before the scheduled deadline", () => {
  assert.match(returnConfirmation("2026-12-30T10:00:00", "100.000 ₫", Date.parse("2026-12-30T09:59:59Z")), /chưa đến hạn.*trước hạn/);
});

test("uses the normal confirmation at and after the deadline", () => {
  for (const now of ["2026-12-30T10:00:00Z", "2026-12-30T11:00:00Z"]) {
    assert.doesNotMatch(returnConfirmation("2026-12-30T17:00:00+07:00", "0 ₫", Date.parse(now)), /trước hạn/);
  }
});
