import { test } from "node:test";
import assert from "node:assert/strict";
import { fetchGemini } from "../src/lib/chat/fetch-gemini.ts";

test("retries a temporary Gemini server error once", async () => {
  let calls = 0;
  const response = await fetchGemini("https://example.test", {}, async () => new Response(null, { status: ++calls === 1 ? 503 : 200 }));
  assert.equal(response.status, 200);
  assert.equal(calls, 2);
});

test("does not retry a rate limit and bounds network retries", async () => {
  let calls = 0;
  const response = await fetchGemini("https://example.test", {}, async () => { calls++; return new Response(null, { status: 429 }); });
  assert.equal(response.status, 429);
  assert.equal(calls, 1);
  calls = 0;
  await assert.rejects(fetchGemini("https://example.test", {}, async () => { calls++; throw new Error("network"); }));
  assert.equal(calls, 2);
});
