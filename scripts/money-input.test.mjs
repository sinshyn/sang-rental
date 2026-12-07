import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const source = readFileSync(new URL("../admin/SangRental.Admin/wwwroot/money-input.js", import.meta.url), "utf8");
function setup() {
  let visible;
  const original = { dataset: {}, value: "1500000.50", id: "price", required: true,
    removeAttribute() {}, hasAttribute() { return false; }, before(input) { visible = input; } };
  const input = { value: "", selectionStart: 0, setAttribute() {}, setSelectionRange(position) { this.selectionStart = position; },
    setCustomValidity(message) { this.validationMessage = message; }, addEventListener(name, callback) { if (name === "input") this.onInput = callback; } };
  const document = { createElement: () => input, querySelectorAll: () => [original], documentElement: {} };
  class MutationObserver { observe() {} }
  const context = vm.createContext({ document, MutationObserver });
  vm.runInContext(source + "\nglobalThis.parse = parseVietnameseMoney;", context);
  return { parse: context.parse, original, visible };
}

test("formats and posts exact Vietnamese money without floating-point conversion", () => {
  const { parse, original, visible } = setup();
  assert.equal(visible.value, "1.500.000,50");
  assert.equal(original.value, "1500000.50");
  assert.equal(original.type, "hidden");
  assert.equal(visible.id, "price");
  visible.value = "99999999999999999,99";
  visible.selectionStart = visible.value.length;
  visible.onInput();
  assert.equal(visible.value, "99.999.999.999.999.999,99");
  assert.equal(original.value, "99999999999999999.99");
  assert.equal(parse("150.000").raw, "150000");
  assert.equal(parse("150.000,25").raw, "150000.25");
});

test("invalid, over-precision and zero values cannot be submitted silently", () => {
  const { visible, original } = setup();
  for (const value of ["150,123", "1,2,3", "abc", "100000000000000000"]) {
    visible.value = value; visible.selectionStart = value.length; visible.onInput();
    assert.notEqual(visible.validationMessage, "");
    assert.equal(original.value, "");
  }
  visible.value = "0"; visible.selectionStart = 1; visible.onInput();
  assert.notEqual(visible.validationMessage, "");
});
