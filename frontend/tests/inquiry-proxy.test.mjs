import assert from "node:assert/strict";
import { POST } from "../src/app/api/inquiry-submit/route.ts";

const originalFetch = globalThis.fetch;
const previousBase = process.env.API_BASE_URL;
const payload = JSON.stringify({ id: "01234567-89ab-cdef-0123-456789abcdef", customerName: "Test Customer", phone: "0900000000", vehicleInterest: "Scooter", pickupLocation: "Test location", note: "Synthetic test" });
const request = (origin = "https://shop.example", body = payload) => new Request("https://shop.example/api/inquiry-submit", {
  method: "POST", headers: { host: "shop.example", origin, "content-type": "application/json" }, body,
});

try {
  process.env.API_BASE_URL = "https://api.example";
  assert.equal((await POST(request("https://other.example"))).status, 403);
  assert.equal((await POST(request("https://shop.example", "x".repeat(8193)))).status, 413);
  globalThis.fetch = async (url, init) => {
    assert.equal(url, "https://api.example/api/inquiries");
    assert.deepEqual(JSON.parse(new TextDecoder().decode(init.body)), JSON.parse(payload));
    return new Response(null, { status: 204 });
  };
  const response = await POST(request());
  assert.equal(response.status, 204);
  assert.equal(response.headers.get("cache-control"), "no-store");
  globalThis.fetch = async () => new Response(null, { status: 503 });
  assert.equal((await POST(request())).status, 503);
  console.log("PASS inquiry proxy submission, origin, size and error handling");
} finally {
  globalThis.fetch = originalFetch;
  if (previousBase === undefined) delete process.env.API_BASE_URL;
  else process.env.API_BASE_URL = previousBase;
}
