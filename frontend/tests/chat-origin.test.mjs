import { test } from "node:test";
import assert from "node:assert/strict";
import { isSameOrigin } from "../src/lib/chat/request-origin.ts";

test("accepts same origin directly and behind the HTTPS proxy", () => {
  assert.equal(isSameOrigin(new Request("http://localhost:3000/api/chat", { headers: { origin: "http://localhost:3000" } })), true);
  assert.equal(isSameOrigin(new Request("http://localhost:3000/api/chat", { headers: { origin: "https://localhost:7448", host: "localhost:7448", "x-forwarded-proto": "https" } })), true);
});

test("rejects a different or malformed origin", () => {
  for (const origin of ["https://example.com", "null", "https://localhost:7448.example.com"]) {
    assert.equal(isSameOrigin(new Request("http://localhost:3000/api/chat", { headers: { origin, host: "localhost:7448", "x-forwarded-proto": "https" } })), false);
  }
});
