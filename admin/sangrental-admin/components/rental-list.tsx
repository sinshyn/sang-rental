"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { Pagination } from "@/components/ui/pagination";
import { apiRequest, ApiError } from "@/services/api-client";

type Rental = { id: string; paymentReference: string; customerName: string; phone: string; modelName: string; licensePlate: string | null; pickupUtc: string; returnUtc: string; physicalVehicleId: string };
type Result = { items: Rental[]; hasNext: boolean; total: number; overdue: number; dueSoon: number; nowUtc: string };
const utc = (value: string) => new Date(value.endsWith("Z") ? value : `${value}Z`);
const date = (value: string) => utc(value).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });

export function RentalList() {
  const [page, setPage] = useState(1); const [pageSize, setPageSize] = useState(15);
  const [search, setSearch] = useState(""); const [query, setQuery] = useState("");
  const [filter, setFilter] = useState(""); const [result, setResult] = useState<Result | null>(null); const [error, setError] = useState("");
  useEffect(() => { const timer = window.setTimeout(() => { setPage(1); setQuery(search.trim()); }, 300); return () => window.clearTimeout(timer); }, [search]);
  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
    if (query) params.set("search", query); if (filter) params.set("filter", filter);
    const load = () => { void apiRequest<Result>(`/api/admin/rentals?${params}`).then(data => { if (active) { setResult(data); setError(""); } }).catch((cause: unknown) => { if (active) { setResult(null); setError(cause instanceof ApiError && cause.status === 401 ? "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại." : cause instanceof ApiError && cause.status === 403 ? "Tài khoản không có quyền xem danh sách." : "Không thể tải danh sách xe đang thuê. Vui lòng thử lại."); } }); };
    load(); const timer = window.setInterval(load, 60000);
    return () => { active = false; window.clearInterval(timer); };
  }, [page, pageSize, query, filter]);
  const now = result ? utc(result.nowUtc).getTime() : 0;
  return <div className="space-y-5">
    <PageHeader title="Xe đang cho thuê" description="Theo dõi các đơn đã xác nhận, đến giờ nhận và chưa ghi nhận thu hồi." />
    <div className="grid gap-4 sm:grid-cols-3">{[["Đang thuê", result?.total], ["Sắp đến hạn (trong 2 ngày)", result?.dueSoon], ["Trễ hạn", result?.overdue]].map(([label, count]) => <div key={label} className="rounded-xl border border-border bg-card p-5"><p className="text-sm text-muted-foreground">{label}</p><p className="mt-2 text-2xl font-semibold">{count ?? "—"}</p></div>)}</div>
    <div className="flex flex-wrap gap-3"><input aria-label="Tìm biển số, tên khách, số điện thoại hoặc mã đơn" placeholder="Tìm biển số, tên khách, số điện thoại hoặc mã đơn" maxLength={150} value={search} onChange={e => setSearch(e.target.value)} className="h-10 min-w-64 flex-1 rounded-lg border border-border bg-card px-3 text-sm" /><select aria-label="Lọc theo hạn trả" value={filter} onChange={e => { setPage(1); setFilter(e.target.value); }} className="h-10 rounded-lg border border-border bg-card px-3 text-sm"><option value="">Tất cả</option><option value="dueSoon">Sắp đến hạn</option><option value="overdue">Trễ hạn</option></select></div>
    <div className="overflow-hidden rounded-xl border border-border bg-card">{error && <p role="alert" className="p-5 text-destructive">{error}</p>}{!result && !error && <p className="p-5">Đang tải...</p>}{result && <><div className="overflow-x-auto rounded-xl border border-border"><table className="admin-data-table data-table w-full min-w-[850px] text-left text-sm"><thead className="border-b border-border"><tr><th className="p-4">Mã đơn</th><th className="p-4">Khách hàng</th><th className="p-4">Xe / biển số</th><th className="p-4">Nhận xe</th><th className="p-4">Hạn trả xe</th><th className="p-4">Trạng thái</th><th className="p-4">Thao tác</th></tr></thead><tbody>{result.items.map(item => { const end = utc(item.returnUtc).getTime(); const status = end < now ? "Trễ hạn" : end <= now + 172800000 ? "Sắp đến hạn" : "Đang thuê"; return <tr key={item.id} className="border-b border-border"><td className="p-4 font-medium">{item.paymentReference}</td><td className="p-4">{item.customerName}<div className="text-xs text-muted-foreground">{item.phone}</div></td><td className="p-4">{item.modelName}<div className="text-xs text-muted-foreground">{item.licensePlate || "Chưa có biển số"}</div></td><td className="p-4">{date(item.pickupUtc)}</td><td className="p-4">{date(item.returnUtc)}</td><td className="p-4">{status}</td><td className="p-4"><Link className="font-medium text-primary hover:underline" href={`/orders/${encodeURIComponent(item.id)}`}>Xem đơn</Link></td></tr>; })}{result.items.length === 0 && <tr><td colSpan={7} className="p-10 text-center text-muted-foreground">Không có xe phù hợp.</td></tr>}</tbody></table></div><div className="p-4"><Pagination page={page} pageSize={pageSize} hasNext={result.hasNext} onPageChange={setPage} onPageSizeChange={size => { setPageSize(size); setPage(1); }} /></div></>}</div>
  </div>;
}
