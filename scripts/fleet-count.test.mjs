import { test } from "node:test";
import assert from "node:assert/strict";
import { countFleetPages, summarizeFleetPages } from "../admin/sangrental-admin/lib/fleet-count.ts";

test("đếm toàn bộ xe qua nhiều trang, kể cả trang cuối đầy", async () => {
  const calls = [];
  const total = await countFleetPages(async page => {
    calls.push(page);
    return page <= 2 ? Array(50).fill({}) : [];
  });
  assert.equal(total, 100);
  assert.deepEqual(calls, [1, 2, 3]);
  assert.equal(await countFleetPages(async () => []), 0);
});

test("không báo tổng khi không tải được một trang", async () => {
  await assert.rejects(countFleetPages(async page => {
    if (page === 2) throw new Error("network");
    return Array(50).fill({});
  }), /network/);
});

test("thống kê mọi trạng thái trên toàn bộ các trang", async () => {
  const pages = [Array(50).fill("Sẵn sàng"), ["Đang cho thuê", "Kiểm tra sau thu hồi", "Đang cho thuê"]];
  const result = await summarizeFleetPages(async page => pages[page - 1], status => status);
  assert.equal(result.total, 53);
  assert.deepEqual(result.byStatus, { "Sẵn sàng": 50, "Đang cho thuê": 2, "Kiểm tra sau thu hồi": 1 });
  await assert.rejects(summarizeFleetPages(async page => { if (page === 2) throw new Error("network"); return pages[0]; }, status => status), /network/);
});
