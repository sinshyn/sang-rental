import assert from "node:assert/strict";
import { GET } from "../src/app/api/catalog/[code]/vouchers/route.ts";

const originalFetch = globalThis.fetch;
const oldBase = process.env.API_BASE_URL;
try {
  process.env.API_BASE_URL = "https://api.example";
  let calls = 0;
  globalThis.fetch = async url => {
    calls++;
    if (calls === 1) { assert.match(String(url), /\/vouchers$/); return new Response(null, { status: 404 }); }
    assert.match(String(url), /\/quote\?/);
    return Response.json({ vouchers: [{ code: "TEST", groupName: "Test", percent: 10, minimumDays: 1, eligible: true, secret: "ignored" }] });
  };
  const response = await GET(new Request("https://shop.example/api/catalog/test/vouchers"), { params: Promise.resolve({ code: "test" }) });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), [{ code: "TEST", groupName: "Test", percent: 10, minimumDays: 1, eligible: false, unavailableReason: null, remainingChargeableDays: "0" }]);
  console.log("PASS legacy voucher listing does not expose eligibility or extra data");
} finally {
  globalThis.fetch = originalFetch;
  if (oldBase === undefined) delete process.env.API_BASE_URL; else process.env.API_BASE_URL = oldBase;
}
