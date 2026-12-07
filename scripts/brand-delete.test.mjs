import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
const source = readFileSync(new URL("../admin/SangRental.Admin/wwwroot/fleet-forms.js", import.meta.url), "utf8").replace('import { invoke } from "./notifications.js";', "");
function setup(confirm, response) {
    let submit, request, destination;
    class Form {
        dataset = { brandId: "42", version: "AAAAAAAAAAE=", confirmMessage: "confirmDeleteBrand" };
        button = { disabled: false }; boundary = { hidden: true, textContent: "" };
        matches(s) { return s === "[data-category-delete], [data-brand-delete]" || s === "[data-brand-delete]"; }
        querySelector(s) { return s === "[data-notification-failure]" ? this.boundary : s.includes("__RequestVerificationToken") ? { value: "csrf-token" } : null; }
        querySelectorAll() { return [this.button]; }
    }
    vm.runInNewContext(source, { HTMLFormElement: Form, invoke: async () => confirm, encodeURIComponent,
        fetch: async (url, options) => { request = { url, options }; return response; },
        document: { addEventListener: (_, fn) => { submit = fn; } },
        window: { addEventListener() {}, location: { assign: url => { destination = url; } } } });
    const form = new Form();
    return { form, run: () => submit({ target: form, preventDefault() {} }), request: () => request, destination: () => destination };
}
test("brand deletion sends DELETE with CSRF and version after confirmation", async () => {
    const h = setup(true, { status: 204 }); await h.run();
    assert.equal(h.request().url, "/api/admin/catalog/brands/42");
    assert.equal(h.request().options.method, "DELETE");
    assert.equal(h.request().options.headers["X-CSRF-TOKEN"], "csrf-token");
    assert.equal(h.request().options.headers["If-Match"], '"AAAAAAAAAAE="');
    assert.equal(h.destination(), "/catalog#brand-heading");
});
test("brand deletion cancellation sends no request", async () => {
    const h = setup(false); await h.run(); assert.equal(h.request(), undefined);
});
test("brand in use displays error and permits another attempt", async () => {
    const h = setup(true, { status: 409, json: async () => ({ code: "catalog.brand_in_use" }) }); await h.run();
    assert.equal(h.form.boundary.hidden, false); assert.match(h.form.boundary.textContent, /đang có mẫu xe/);
    assert.equal(h.form.button.disabled, false); assert.equal(h.destination(), undefined);
});
