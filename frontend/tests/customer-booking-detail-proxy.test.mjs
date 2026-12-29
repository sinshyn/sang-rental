import assert from "node:assert/strict";
import { GET } from "../src/app/api/customer/[...path]/route.ts";

const originalFetch = globalThis.fetch;
const previousEnabled = process.env.CUSTOMER_IDENTITY_UI_ENABLED;
const previousBase = process.env.API_BASE_URL;
const id = "12345678-1234-4234-8234-123456789abc";
try {
  process.env.CUSTOMER_IDENTITY_UI_ENABLED = "true";
  process.env.API_BASE_URL = "https://api.example";
  globalThis.fetch = async (url, init) => {
    assert.equal(url.href, `https://api.example/api/customer/bookings/${id}`);
    assert.equal(init.headers.get("cookie"), "__Host-SangRental.Customer=example");
    return Response.json({ id });
  };
  const response = await GET(new Request(`https://shop.example/api/customer/bookings/${id}`, { headers: { cookie: "__Host-SangRental.Customer=example; unrelated=secret" } }), { params: Promise.resolve({ path: ["bookings", id] }) });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal((await GET(new Request("https://shop.example/api/customer/bookings/invalid"), { params: Promise.resolve({ path: ["bookings", "invalid"] }) })).status, 404);
  console.log("PASS customer booking detail proxy");
} finally {
  globalThis.fetch = originalFetch;
  if (previousEnabled === undefined) delete process.env.CUSTOMER_IDENTITY_UI_ENABLED; else process.env.CUSTOMER_IDENTITY_UI_ENABLED = previousEnabled;
  if (previousBase === undefined) delete process.env.API_BASE_URL; else process.env.API_BASE_URL = previousBase;
}
