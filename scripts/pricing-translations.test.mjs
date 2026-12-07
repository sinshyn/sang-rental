import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("pricing messages cover six locales and preserve substitutions", () => {
  const catalog = JSON.parse(readFileSync(new URL("../frontend/src/messages/pricing.json", import.meta.url), "utf8"));
  const keys = Object.keys(catalog.vi).sort();
  assert.deepEqual(Object.keys(catalog).sort(), ["en", "ja", "ko", "th", "vi", "zh-CN"].sort());
  for (const locale of Object.keys(catalog)) {
    assert.deepEqual(Object.keys(catalog[locale]).sort(), keys, `${locale} keys`);
    for (const key of keys) {
      assert.ok(catalog[locale][key].trim(), `${locale}.${key} is empty`);
      const placeholders = value => [...value.matchAll(/\{[^}]+\}/g)].map(match => match[0]).sort();
      assert.deepEqual(placeholders(catalog[locale][key]), placeholders(catalog.vi[key]), `${locale}.${key} substitutions`);
    }
  }
});
