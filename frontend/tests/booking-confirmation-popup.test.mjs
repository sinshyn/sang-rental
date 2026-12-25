import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createNotifications } from "../src/lib/notification-core.ts";

const messages = JSON.parse(await readFile(new URL("../src/messages/notifications.json", import.meta.url), "utf8"));
test("payment confirmation popup returns the selected action and permits dismissal", async () => {
  let choice = { isConfirmed: true };
  let shown;
  const notifications = createNotifications(async () => ({ fire: async options => { shown = options; return choice; }, close() {}, showLoading() {} }), messages);
  assert.equal(await notifications.bookingConfirmed(), "order");
  assert.equal(shown.icon, "success");
  assert.equal(shown.showCloseButton, true);
  choice = { isDenied: true };
  assert.equal(await notifications.bookingConfirmed(), "browse");
  choice = {};
  assert.equal(await notifications.bookingConfirmed(), "dismiss");
});
