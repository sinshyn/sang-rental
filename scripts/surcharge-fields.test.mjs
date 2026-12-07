import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

test("custom surcharge fields follow selection and support enhanced navigation", () => {
  const inputs = [{ required: false }, { required: false }];
  const fields = { hidden: false, disabled: false, querySelectorAll: () => inputs };
  class HTMLInputElement {
    checked = false;
    form = { querySelector: () => fields };
    matches = selector => selector === "[data-surcharge-toggle]";
  }
  const toggle = new HTMLInputElement();
  let onChange;
  const document = { querySelectorAll: () => [toggle], addEventListener: (event, handler) => { if (event === "change") onChange = handler; } };
  vm.runInNewContext(readFileSync(new URL("../admin/SangRental.Admin/wwwroot/surcharge-fields.js", import.meta.url), "utf8"), { document, HTMLInputElement });
  assert.equal(fields.hidden, true);
  assert.equal(fields.disabled, true);
  toggle.checked = true;
  onChange({ target: toggle });
  assert.equal(fields.hidden, false);
  assert.equal(fields.disabled, false);
  assert.ok(inputs.every(input => input.required));
  toggle.checked = false;
  onChange({ target: toggle });
  assert.equal(fields.hidden, true);
  assert.ok(inputs.every(input => !input.required));
});
