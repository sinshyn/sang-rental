import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const read = path => readFileSync(resolve(root, path), "utf8");

test("public catalog routes and publication guards are wired", () => {
  const api = read("backend/SangRental.Api/PublicCatalogEndpoints.cs");
  const program = read("backend/SangRental.Api/Program.cs");
  const publication = read("backend/SangRental.Infrastructure/Persistence/CatalogPublicationCommandService.cs");
  assert.match(api, /\/api\/catalog/);
  assert.match(api, /MapGet\("\/facets"/);
  assert.match(api, /MapGet\("\/models"/);
  assert.match(program, /MapPublicCatalogEndpoints\(\)/);
  assert.match(publication, /If-Match|expectedVersion/);
  assert.match(publication, /SqlApplicationLock/);
  assert.match(publication, /CatalogFleetAuditEvent/);
});

test("frontend catalog stays server-only and does not expose fabricated pricing", () => {
  const adapter = read("frontend/src/lib/catalog/api.ts");
  const page = read("frontend/src/app/page.tsx");
  assert.match(adapter, /process\.env\.API_BASE_URL/);
  assert.match(adapter, /cache: "no-store"/);
  assert.match(page, /getCatalogModels/);
  assert.doesNotMatch(page, /\$\s*\d|₫\s*\d|review/i);
});

