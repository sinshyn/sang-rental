"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Pagination } from "@/components/ui/pagination";
import { apiRequest } from "@/services/api-client";

type Item = { id: string; customerName: string; phone: string; email: string | null; modelName: string; vehicleCode: string; pickupLocation: string;
  returnLocation: string; pickupUtc: string; returnUtc: string; status: string; totalAmount: number; dueNow: number; dueAtPickup: number; paymentReference: string };
type Result = { items: Item[]; hasNext: boolean };
const states: Record<string, string> = { Held: "Chờ thanh toán", Confirmed: "Đã xác nhận", Expired: "Hết giữ chỗ", Cancelled: "Đã hủy" };
const date = (value: string) => new Date(value.endsWith("Z") ? value : `${value}Z`).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
const money = (value: number) => new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(value);

export function BookingList() {
  const [page, setPage] = useState(1); const [pageSize, setPageSize] = useState(15);
  const [result, setResult] = useState<Result | null>(null); const [error, setError] = useState("");
  useEffect(() => { let active = true; apiRequest<Result>(`/api/admin/bookings?page=${page}&pageSize=${pageSize}`)
    .then(data => { if (active) { setResult(data); setError(""); } })
    .catch(() => { if (active) { setResult(null); setError("Không thể tải đơn đặt xe."); } }); return () => { active = false; }; }, [page, pageSize]);
  return <div className="space-y-5"><PageHeader title="Đơn đặt xe" /><Card><CardContent>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {result && <><div className="overflow-x-auto"><table className="data-table w-full text-left text-sm"><thead><tr>
      <th>Khách hàng</th><th>Xe</th><th>Nhận xe</th><th>Trả xe</th><th>Thanh toán</th><th>Trạng thái</th>
    </tr></thead><tbody>{result.items.map(item => <tr key={item.id}><td>{item.customerName}<div><a className="text-primary" href={`tel:${item.phone}`}>{item.phone}</a></div>{item.email && <div>{item.email}</div>}</td>
      <td>{item.modelName}<div className="text-muted-foreground">{item.vehicleCode}</div></td><td>{date(item.pickupUtc)}<div>{item.pickupLocation}</div></td>
      <td>{date(item.returnUtc)}<div>{item.returnLocation}</div></td><td>{money(item.totalAmount)}<div>Trả ngay: {money(item.dueNow)}</div><div>Còn lại: {money(item.dueAtPickup)}</div><div>{item.paymentReference}</div></td>
      <td>{states[item.status] ?? "Cần kiểm tra"}</td></tr>)}</tbody></table></div>
      {result.items.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">Chưa có đơn đặt xe.</p>}
      <Pagination page={page} pageSize={pageSize} hasNext={result.hasNext} onPageChange={setPage} onPageSizeChange={size => { setPageSize(size); setPage(1); }} /></>}
  </CardContent></Card></div>;
}
