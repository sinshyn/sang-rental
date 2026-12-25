import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createNotifications } from "../src/lib/notification-core.ts";

const messages = JSON.parse(await readFile(new URL("../src/messages/notifications.json", import.meta.url), "utf8"));
const bookingMessages = JSON.parse(await readFile(new URL("../src/messages/booking.json", import.meta.url), "utf8"));

test("booking failures and unknown outcomes have distinct alerts", async () => {
  let shown;
  const notifications = createNotifications(async () => ({ fire: async options => { shown = options; return {}; }, close() {}, showLoading() {} }), messages, bookingMessages.vi);
  await notifications.bookingError("inventoryUnavailable");
  assert.equal(shown.icon, "error");
  assert.equal(shown.text, bookingMessages.vi.inventoryUnavailable);
  await notifications.bookingError("pending");
  assert.equal(shown.icon, "warning");
  assert.equal(shown.text, bookingMessages.vi.pending);
});
