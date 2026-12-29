import assert from "node:assert/strict";
import test from "node:test";
import { createNotifications } from "../src/lib/notification-core.ts";
import { saveBookingDraft, takeBookingDraft } from "../src/components/catalog/booking-draft.ts";
import messages from "../src/messages/notifications.json" with { type: "json" };
import bookingMessages from "../src/messages/booking.json" with { type: "json" };

test("out-of-stock dialog returns the selected action", async () => {
  let choice = { isConfirmed: true }, shown;
  const notifications = createNotifications(async () => ({ fire: async options => { shown = options; return choice; }, close() {}, showLoading() {} }), messages, bookingMessages.vi);
  assert.equal(await notifications.bookingUnavailable(), "vehicle");
  assert.equal(shown.confirmButtonText, bookingMessages.vi.changeVehicle);
  assert.equal(shown.denyButtonText, bookingMessages.vi.changeDates);
  choice = { isDenied: true };
  assert.equal(await notifications.bookingUnavailable(), "dates");
  choice = {};
  assert.equal(await notifications.bookingUnavailable(), "dismiss");
});

test("draft is transferred once in memory, including selected documents", () => {
  const file = new File(["fixture"], "test.jpg", { type: "image/jpeg" });
  const draft = { pickup: "2030-01-01T08:00", files: { identity: file, license: null } };
  saveBookingDraft(draft);
  assert.equal(takeBookingDraft(), draft);
  assert.equal(takeBookingDraft(), null);
});
