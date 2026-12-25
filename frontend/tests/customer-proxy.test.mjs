import assert from "node:assert/strict";
import { GET, POST } from "../src/app/api/customer/[...path]/route.ts";

const originalFetch = globalThis.fetch;
const oldEnabled = process.env.CUSTOMER_IDENTITY_UI_ENABLED;
const oldBase = process.env.API_BASE_URL;
const context = path => ({ params: Promise.resolve({ path }) });
try {
  process.env.CUSTOMER_IDENTITY_UI_ENABLED = "false";
  assert.equal((await GET(new Request("https://shop.example/api/customer/csrf"), context(["csrf"]))).status, 503);
  process.env.CUSTOMER_IDENTITY_UI_ENABLED = "true";
  process.env.API_BASE_URL = "https://api.example";
  const body = JSON.stringify({ username: "test", password: "test" });
  const rejected = await POST(new Request("https://shop.example/api/customer/auth/login", {
    method: "POST", headers: { host: "shop.example", origin: "https://attacker.example", "content-type": "application/json" }, body,
  }), context(["auth", "login"]));
  assert.equal(rejected.status, 403);
  let called = false;
  globalThis.fetch = async (url, options) => {
    called = true;
    assert.equal(url.href, "https://api.example/api/customer/auth/login");
    assert.equal(options.headers.get("cookie"), "__Host-SangRental.Customer=customer; __Host-SangRental.Antiforgery=csrf");
    assert.equal(options.headers.get("x-csrf-token"), "synthetic-token");
    const headers = new Headers();
    headers.append("set-cookie", "__Host-SangRental.Customer=new; Secure; Path=/; HttpOnly");
    headers.append("set-cookie", "unrelated=secret; Secure; Path=/");
    return new Response(null, { status: 204, headers });
  };
  const result = await POST(new Request("https://shop.example/api/customer/auth/login", { method: "POST", body,
    headers: { host: "shop.example", origin: "https://shop.example", "content-type": "application/json", "x-csrf-token": "synthetic-token",
      cookie: "__Host-SangRental.Admin=admin; __Host-SangRental.Customer=customer; __Host-SangRental.Antiforgery=csrf" } }), context(["auth", "login"]));
  assert.equal(result.status, 204);
  assert.equal(called, true);
  assert.equal(result.headers.getSetCookie().length, 1);
  assert.ok(result.headers.getSetCookie()[0].startsWith("__Host-SangRental.Customer="));
  globalThis.fetch = async (url, options) => {
    assert.equal(url.href, "https://api.example/api/customer/auth/google");
    assert.equal(options.headers.get("x-csrf-token"), "synthetic-token");
    return Response.json({ code: "username_required" });
  };
  const google = await POST(new Request("https://shop.example/api/customer/auth/google", { method: "POST", body: JSON.stringify({ credential: "synthetic-token" }),
    headers: { host: "shop.example", origin: "https://shop.example", "content-type": "application/json", "x-csrf-token": "synthetic-token" } }), context(["auth", "google"]));
  assert.equal((await google.json()).code, "username_required");
  const oversized = await POST(new Request("https://shop.example/api/customer/auth/login", { method: "POST", body: "x".repeat(16385),
    headers: { host: "shop.example", origin: "https://shop.example", "content-type": "application/json" } }), context(["auth", "login"]));
  assert.equal(oversized.status, 413);
  assert.equal((await GET(new Request("https://shop.example/api/customer/unknown"), context(["unknown"]))).status, 404);
  globalThis.fetch = async url => {
    assert.equal(url.href, "https://api.example/api/customer/bookings?page=2");
    return Response.json({ items: [], hasNext: false });
  };
  assert.equal((await GET(new Request("https://shop.example/api/customer/bookings?page=2"), context(["bookings"]))).status, 200);
  assert.equal((await GET(new Request("https://shop.example/api/customer/bookings?page=0"), context(["bookings"]))).status, 400);
  console.log("PASS customer proxy feature gate, origin, size, route and cookie isolation");
} finally {
  globalThis.fetch = originalFetch;
  if (oldEnabled === undefined) delete process.env.CUSTOMER_IDENTITY_UI_ENABLED; else process.env.CUSTOMER_IDENTITY_UI_ENABLED = oldEnabled;
  if (oldBase === undefined) delete process.env.API_BASE_URL; else process.env.API_BASE_URL = oldBase;
}
