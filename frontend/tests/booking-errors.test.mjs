import assert from "node:assert/strict";
import { POST } from "../src/app/api/booking-submit/route.ts";

const originalFetch = globalThis.fetch;
const oldEnabled = process.env.BOOKING_UI_ENABLED;
const oldBase = process.env.API_BASE_URL;
const oldIdentity = process.env.CUSTOMER_IDENTITY_UI_ENABLED;
const request = () => new Request("https://shop.example/api/booking-submit", { method: "POST", headers: { host: "shop.example", origin: "https://shop.example", "content-type": "application/json" }, body: "{}" });
try {
  process.env.BOOKING_UI_ENABLED = "true";
  process.env.CUSTOMER_IDENTITY_UI_ENABLED = "false";
  process.env.API_BASE_URL = "https://api.example";
  globalThis.fetch = async () => Response.json({ code: "booking.delivery_unavailable", detail: "private" }, { status: 409 });
  const delivery = await POST(request());
  assert.equal(delivery.status, 409);
  assert.deepEqual(await delivery.json(), { code: "booking.delivery_unavailable" });
  globalThis.fetch = async () => Response.json({ code: "booking.unavailable" }, { status: 409 });
  assert.deepEqual(await (await POST(request())).json(), { code: "booking.unavailable" });
  globalThis.fetch = async () => Response.json({ code: "unknown", detail: "private" }, { status: 400 });
  const unknown = await POST(request());
  assert.equal(unknown.status, 400);
  assert.equal(await unknown.text(), "");
  console.log("PASS booking error allowlist and response privacy");
} finally {
  globalThis.fetch = originalFetch;
  if (oldEnabled === undefined) delete process.env.BOOKING_UI_ENABLED; else process.env.BOOKING_UI_ENABLED = oldEnabled;
  if (oldBase === undefined) delete process.env.API_BASE_URL; else process.env.API_BASE_URL = oldBase;
  if (oldIdentity === undefined) delete process.env.CUSTOMER_IDENTITY_UI_ENABLED; else process.env.CUSTOMER_IDENTITY_UI_ENABLED = oldIdentity;
}
