import assert from "node:assert/strict";
import test from "node:test";
import { createNotifications } from "../src/lib/notification-core.ts";
import { POST } from "../src/app/api/booking-submit/route.ts";
import messages from "../src/messages/notifications.json" with { type: "json" };
import bookingMessages from "../src/messages/booking.json" with { type: "json" };

test("model without physical vehicles only offers changing model", async () => {
  let displayed;
  const notifications = createNotifications(async () => ({ fire: async options => { displayed = options; return { isDenied: true }; }, close() {}, showLoading() {} }), messages, bookingMessages.vi);
  assert.equal(await notifications.bookingUnavailable(true), "dismiss");
  assert.equal(displayed.text, bookingMessages.vi.inventoryUnavailable);
  assert.equal(displayed.showDenyButton, false);
  assert.equal(displayed.confirmButtonText, bookingMessages.vi.changeVehicle);
});

test("booking proxy forwards the no-vehicle error without private details", async () => {
  const fetchOriginal = globalThis.fetch;
  const env = { ...process.env };
  try {
    process.env.BOOKING_UI_ENABLED = "true";
    process.env.CUSTOMER_IDENTITY_UI_ENABLED = "false";
    process.env.API_BASE_URL = "https://api.example";
    globalThis.fetch = async () => Response.json({ code: "booking.no_physical_vehicles", detail: "private" }, { status: 409 });
    const response = await POST(new Request("https://shop.example/api/booking-submit", { method: "POST", headers: { host: "shop.example", origin: "https://shop.example", "content-type": "application/json" }, body: "{}" }));
    assert.equal(response.status, 409);
    assert.deepEqual(await response.json(), { code: "booking.no_physical_vehicles" });
  } finally {
    globalThis.fetch = fetchOriginal;
    for (const key of ["BOOKING_UI_ENABLED", "CUSTOMER_IDENTITY_UI_ENABLED", "API_BASE_URL"]) {
      if (env[key] === undefined) delete process.env[key]; else process.env[key] = env[key];
    }
  }
});
