import assert from "node:assert/strict";
import { fetchQuoteWithSessionFallback } from "../src/lib/catalog/quote-fetch.ts";

const originalFetch = globalThis.fetch;
const url = "https://api.example/quote?voucher=LOYAL";
const authenticated = () => new Headers({ Accept: "application/json", Cookie: "__Host-SangRental.Customer=synthetic" });
try {
  let calls = [];
  globalThis.fetch = async (target, options) => {
    calls.push({ target, cookie: options.headers.get("cookie") });
    return calls.length === 1 ? new Response(null, { status: 401 }) : Response.json({ vouchers: [{ code: "LOYAL", eligible: false, unavailableReason: "customer_unverified" }] });
  };
  const result = await fetchQuoteWithSessionFallback(url, authenticated(), true);
  assert.equal(result.status, 200);
  assert.deepEqual(calls, [{ target: url, cookie: "__Host-SangRental.Customer=synthetic" }, { target: url, cookie: null }]);
  assert.equal((await result.json()).vouchers[0].eligible, false);

  calls = [];
  globalThis.fetch = async (_target, options) => { calls.push(options.headers.get("cookie")); return Response.json({ authenticated: true }); };
  assert.equal((await fetchQuoteWithSessionFallback(url, authenticated(), true)).status, 200);
  assert.deepEqual(calls, ["__Host-SangRental.Customer=synthetic"]);

  calls = [];
  globalThis.fetch = async (_target, options) => { calls.push(options.headers.get("cookie")); return new Response(null, { status: 403 }); };
  assert.equal((await fetchQuoteWithSessionFallback(url, authenticated(), true)).status, 403);
  assert.equal(calls.length, 1);

  calls = [];
  globalThis.fetch = async (_target, options) => { calls.push(options.headers.get("cookie")); return new Response(null, { status: 401 }); };
  assert.equal((await fetchQuoteWithSessionFallback(url, new Headers(), false)).status, 401);
  assert.deepEqual(calls, [null]);
  console.log("PASS quote xử lý cookie hết hạn và giữ kiểm tra voucher");
} finally { globalThis.fetch = originalFetch; }
