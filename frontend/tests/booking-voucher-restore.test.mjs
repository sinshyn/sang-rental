import assert from "node:assert/strict";
import test from "node:test";
import { restoreEligibleVouchers } from "../src/lib/catalog/voucher-selection.ts";
import { saveBookingDraft, takeBookingDraft } from "../src/components/catalog/booking-draft.ts";

test("draft retains chosen vouchers and schedule when switching models", () => {
  const draft = { pickup: "2030-01-01T08:00", dropoff: "2030-01-03T08:00", voucherCodes: ["3NGAY", "ONLINE"] };
  saveBookingDraft(draft);
  assert.deepEqual(takeBookingDraft(), draft);
});

test("restore accepts eligible vouchers and rejects missing, unavailable and conflicting codes", () => {
  const options = [
    { code: "3NGAY", groupName: "duration", eligibilityKind: "Duration", eligible: true },
    { code: "7NGAY", groupName: "long", eligibilityKind: "Duration", eligible: true },
    { code: "ONLINE", groupName: "online", eligibilityKind: "OnlinePayment", eligible: true },
    { code: "OLD", groupName: "returning", eligibilityKind: "ReturningCustomer", eligible: false },
  ];
  assert.deepEqual(restoreEligibleVouchers(["3ngay", "ONLINE", "7NGAY", "OLD", "MISSING"], options), { accepted: ["3NGAY", "ONLINE"], rejected: ["7NGAY", "OLD", "MISSING"] });
  assert.deepEqual(restoreEligibleVouchers(["OLD"], []), { accepted: [], rejected: ["OLD"] });
});
