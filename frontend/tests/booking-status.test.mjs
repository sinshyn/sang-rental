import assert from "node:assert/strict";
import { bookingStatus } from "../src/components/customer/booking-status.ts";

assert.equal(bookingStatus({ status: "Held" }), "Held");
assert.equal(bookingStatus({ status: "Confirmed" }), "Confirmed");
assert.equal(bookingStatus({ status: "Confirmed", handedOver: true }), "Handover");
assert.equal(bookingStatus({ status: "Confirmed", handedOver: true, returned: true }), "Returned");
assert.equal(bookingStatus({ status: "Expired" }), "Cancelled");
assert.equal(bookingStatus({ status: "Cancelled", handedOver: true }), "Cancelled");
console.log("PASS customer booking status transitions");
