import assert from "node:assert/strict";
import test from "node:test";
import { POST } from "../src/app/api/booking-submit/route.ts";

test("expired customer cookie is dropped only after a confirmed anonymous session", async () => {
  const original = globalThis.fetch;
  const previous = [process.env.BOOKING_UI_ENABLED, process.env.CUSTOMER_IDENTITY_UI_ENABLED, process.env.API_BASE_URL];
  process.env.BOOKING_UI_ENABLED = "true"; process.env.CUSTOMER_IDENTITY_UI_ENABLED = "true"; process.env.API_BASE_URL = "https://api.example";
  const makeRequest = (csrf = false) => new Request("https://shop.example/api/booking-submit", { method: "POST", headers: { host: "shop.example", origin: "https://shop.example", "content-type": "application/json", cookie: "__Host-SangRental.Customer=expired", ...(csrf ? { "x-csrf-token": "synthetic" } : {}) }, body: "{}" });
  try {
    let sessionStatus = 401, calls = [];
    globalThis.fetch = async (url, options) => {
      calls.push({ url, options });
      if (url.endsWith("/session")) return new Response(null, { status: sessionStatus });
      return Response.json({ code: "booking.unavailable" }, { status: 409 });
    };
    let response = await POST(makeRequest());
    assert.equal(response.status, 409);
    assert.equal(calls.length, 2);
    assert.equal(calls[1].options.headers.has("cookie"), false);
    sessionStatus = 200; calls = [];
    response = await POST(makeRequest());
    assert.equal(response.status, 400);
    assert.equal(calls.length, 1);
    sessionStatus = 503; calls = [];
    response = await POST(makeRequest());
    assert.equal(response.status, 503);
    assert.equal(calls.length, 1);
    calls = [];
    response = await POST(makeRequest(true));
    assert.equal(response.status, 409);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].options.headers.get("x-csrf-token"), "synthetic");
    assert.equal(calls[0].options.headers.get("cookie"), "__Host-SangRental.Customer=expired");
  } finally {
    globalThis.fetch = original;
    for (const [i, key] of ["BOOKING_UI_ENABLED", "CUSTOMER_IDENTITY_UI_ENABLED", "API_BASE_URL"].entries()) {
      if (previous[i] === undefined) delete process.env[key]; else process.env[key] = previous[i];
    }
  }
});
