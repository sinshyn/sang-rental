import assert from "node:assert/strict";
import { resolveGoogleMap, resolveGoogleMapWithFallback } from "../src/lib/catalog/google-map.ts";

const originalFetch = globalThis.fetch;
try {
  let calls = 0;
  globalThis.fetch = async (url, options) => {
    calls++;
    assert.equal(url.hostname, "maps.app.goo.gl");
    assert.equal(options.redirect, "manual");
    return new Response(null, { status: 302, headers: { location: "https://www.google.com/maps/place/Test/@16.1,108.1,17z/data=!3d16.065676!4d108.244854" } });
  };
  const short = await resolveGoogleMap("https://maps.app.goo.gl/Example123");
  assert.equal(short.query, "Test");
  assert.equal(short.link, "https://maps.app.goo.gl/Example123");
  assert.equal((await resolveGoogleMap("https://www.google.com/maps/place/Test/@16.1,108.2,17z")).query, "Test");
  assert.equal((await resolveGoogleMap("https://www.google.com/maps/@16.1,108.2,17z")).query, "16.1,108.2");
  assert.equal((await resolveGoogleMap("123 Đường Biển")).query, "123 Đường Biển");
  assert.equal(await resolveGoogleMap("https://maps.app.goo.gl.evil.test/Example123"), null);
  assert.equal(calls, 1);
  globalThis.fetch = async () => new Response(null, { status: 302, headers: { location: "http://127.0.0.1/private" } });
  assert.deepEqual(await resolveGoogleMap("https://maps.app.goo.gl/Example123"), { link: "https://maps.app.goo.gl/Example123", query: null });
  assert.deepEqual(await resolveGoogleMapWithFallback("https://maps.app.goo.gl/Example123", "123 Đường Biển"), { link: "https://maps.app.goo.gl/Example123", query: "123 Đường Biển" });
  console.log("PASS: Google Maps links, coordinates and redirect validation");
} finally { globalThis.fetch = originalFetch; }
