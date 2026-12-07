import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
const source = readFileSync(new URL("../admin/SangRental.Admin/wwwroot/fleet-forms.js", import.meta.url), "utf8").replace('import { invoke } from "./notifications.js";', "");
function setup(confirm) {
  let handler; const calls = [];
  class Form {
    dataset = { confirmMessage: "confirm" }; button = { disabled: false }; boundary = { hidden: true }; submissions = 0;
    matches(s) { return s === "[data-visibility-form]"; }
    querySelector(s) { return s === "[data-notification-failure]" ? this.boundary : null; }
    querySelectorAll() { return [this.button]; }
    submit() { this.submissions++; }
  }
  vm.runInNewContext(source, { HTMLFormElement: Form, invoke: async m => { calls.push(m); return confirm; }, document: { addEventListener: (_, fn) => { handler = fn; } }, window: { addEventListener() {} } });
  const form = new Form(); return { form, calls, run: () => handler({ target: form, preventDefault() {} }) };
}
test("visibility confirmation sends native form without stuck loading", async () => { const h = setup(true); await h.run(); assert.deepEqual(h.calls, ["confirm"]); assert.equal(h.form.submissions, 1); });
test("visibility cancellation does not send form", async () => { const h = setup(false); await h.run(); assert.equal(h.form.submissions, 0); assert.equal(h.form.button.disabled, false); });
