import { test } from "node:test";
import assert from "node:assert/strict";
import { isBookingDocumentOriginAllowed } from "../src/app/api/booking-documents/origin.ts";

const request = (origin, host, proto, url = "http://localhost:3000/api/booking-documents/id") => new Request(url, { headers: { origin, host, ...(proto ? { "x-forwarded-proto": proto } : {}) } });

test("accepts the customer HTTPS proxy and local development", () => {
  assert.equal(isBookingDocumentOriginAllowed(request("https://localhost:7448", "localhost:7448", "https")), true);
  assert.equal(isBookingDocumentOriginAllowed(request("http://localhost:3000", "localhost:3000")), true);
});

test("rejects cross-origin, wrong protocol and non-local HTTP", () => {
  assert.equal(isBookingDocumentOriginAllowed(request("https://evil.example", "localhost:7448", "https")), false);
  assert.equal(isBookingDocumentOriginAllowed(request("http://localhost:7448", "localhost:7448", "https")), false);
  assert.equal(isBookingDocumentOriginAllowed(request("http://example.com", "example.com", "http")), false);
  assert.equal(isBookingDocumentOriginAllowed(new Request("http://localhost:3000/")), false);
});
