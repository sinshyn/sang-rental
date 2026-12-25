import assert from "node:assert/strict";
import { POST } from "../src/app/api/booking-documents/[id]/route.ts";

const originalFetch = globalThis.fetch;
const keys = ["BOOKING_UI_ENABLED", "NEXT_PUBLIC_BOOKING_DOCUMENTS_ENABLED", "API_BASE_URL"];
const previous = Object.fromEntries(keys.map(key => [key, process.env[key]]));
const id = "01234567-89ab-cdef-0123-456789abcdef";
const params = { params: Promise.resolve({ id }) };
const request = (origin = "https://shop.example", body = "--test--") => new Request(`https://shop.example/api/booking-documents/${id}`, {
  method: "POST", headers: { origin, "content-type": "multipart/form-data; boundary=test", "x-booking-document-token": "synthetic-token", cookie: "private=must-not-forward" }, body,
});
try {
  process.env.BOOKING_UI_ENABLED = "true";
  process.env.NEXT_PUBLIC_BOOKING_DOCUMENTS_ENABLED = "false";
  assert.equal((await POST(request(), params)).status, 503);
  process.env.NEXT_PUBLIC_BOOKING_DOCUMENTS_ENABLED = "true";
  process.env.API_BASE_URL = "https://api.example";
  assert.equal((await POST(request("https://attacker.example"), params)).status, 403);
  globalThis.fetch = async (url, init) => {
    assert.equal(url, `https://api.example/api/bookings/${id}/documents`);
    assert.equal(init.headers["X-Booking-Document-Token"], "synthetic-token");
    assert.equal(Object.keys(init.headers).some(key => key.toLowerCase() === "cookie"), false);
    assert.equal(new TextDecoder().decode(init.body), "--test--");
    return new Response(null, { status: 204 });
  };
  const response = await POST(request(), params);
  assert.equal(response.status, 204);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal((await POST(request("https://shop.example", new Uint8Array(22 * 1024 * 1024 + 1)), params)).status, 413);
  process.env.API_BASE_URL = "http://api.example";
  assert.equal((await POST(request(), params)).status, 503);
  console.log("PASS document proxy origin, size, capability and privacy checks");
} finally {
  globalThis.fetch = originalFetch;
  for (const key of keys) previous[key] === undefined ? delete process.env[key] : process.env[key] = previous[key];
}
