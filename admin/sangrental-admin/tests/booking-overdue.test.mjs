import assert from "node:assert/strict";
import { isBookingOverdue } from "../lib/booking-overdue.ts";

const now = Date.parse("2026-12-29T12:00:00Z");
const booking = { status: "Confirmed", returned: false, pickupUtc: "2026-12-28T12:00:00", returnUtc: "2026-12-29T11:00:00" };
assert.equal(isBookingOverdue(booking, now), true);
assert.equal(isBookingOverdue({ ...booking, returned: true }, now), false);
assert.equal(isBookingOverdue({ ...booking, status: "Cancelled" }, now), false);
assert.equal(isBookingOverdue({ ...booking, status: "Held" }, now), false);
assert.equal(isBookingOverdue({ ...booking, pickupUtc: "2026-12-30T12:00:00Z" }, now), false);
assert.equal(isBookingOverdue({ ...booking, returnUtc: "2026-12-29T12:00:00Z" }, now), false);
assert.equal(isBookingOverdue({ ...booking, returnUtc: "invalid" }, now), false);
assert.equal(isBookingOverdue({ ...booking, returnUtc: "2026-12-29T18:59:00+07:00" }, now), true);
console.log("PASS overdue booking status");
