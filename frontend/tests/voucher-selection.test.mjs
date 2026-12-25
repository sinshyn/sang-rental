import assert from "node:assert/strict";
import { toggleVoucher } from "../src/lib/catalog/voucher-selection.ts";

const vouchers = [
  { code: "3NGAY", groupName: "3 ngày", eligibilityKind: "Duration" },
  { code: "7NGAY", groupName: "7 ngày", eligibilityKind: "Duration" },
  { code: "KHACHCU", groupName: "Khách cũ", eligibilityKind: "ReturningCustomer" },
  { code: "OTHER", groupName: "KHÁCH CŨ", eligibilityKind: "OnlinePayment" },
];
assert.deepEqual(toggleVoucher(["3NGAY", "KHACHCU"], vouchers[1], vouchers), ["KHACHCU", "7NGAY"]);
assert.deepEqual(toggleVoucher(["7NGAY"], vouchers[0], vouchers), ["3NGAY"]);
assert.deepEqual(toggleVoucher(["3NGAY", "KHACHCU"], vouchers[0], vouchers), ["KHACHCU"]);
assert.deepEqual(toggleVoucher(["3NGAY", "KHACHCU"], vouchers[3], vouchers), ["3NGAY", "OTHER"]);
console.log("PASS voucher selection replaces same type or group and preserves other types");
