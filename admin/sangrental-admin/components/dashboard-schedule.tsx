"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCalendarDays, faClock, faTriangleExclamation, faLocationDot } from "@fortawesome/free-solid-svg-icons";
import { apiRequest } from "@/services/api-client";

type Booking = { id: string; paymentReference: string; customerName: string; phone: string; modelName: string; licensePlate: string | null; pickupUtc: string; returnUtc: string; pickupLocation: string; returnLocation: string; returned: boolean };
type Schedule = { nowUtc: string; deliveryCount: number; returnCount: number; dueCount: number; lateCount: number; deliveryItems: Booking[]; returnItems: Booking[]; dueItems: Booking[]; lateItems: Booking[] };
const instant = (value: string) => new Date(/(?:Z|[+-]\d\d:\d\d)$/i.test(value) ? value : `${value}Z`);
const time = (value: string) => new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit" }).format(instant(value));
const date = (value: string) => new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short" }).format(instant(value));

export function DashboardSchedule() {
  const [data, setData] = useState<Schedule | null>(null);
  const [failed, setFailed] = useState(false);
  const [filter, setFilter] = useState<"all" | "delivery" | "return">("all");
  useEffect(() => {
    let active = true;
    const load = () => { void apiRequest<Schedule>("/api/admin/dashboard/schedule").then(value => { if (active) { setData(value); setFailed(false); } }).catch(() => { if (active) { setData(null); setFailed(true); } }); };
    load(); const timer = window.setInterval(load, 60000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);
  const events = data ? [...data.deliveryItems.map(item => ({ item, kind: "delivery" as const, at: item.pickupUtc, location: item.pickupLocation })), ...data.returnItems.map(item => ({ item, kind: "return" as const, at: item.returnUtc, location: item.returnLocation }))].filter(event => filter === "all" || event.kind === filter).sort((a, b) => instant(a.at).getTime() - instant(b.at).getTime()) : [];
  return <div className="xl:col-span-7 space-y-5">
    {failed && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">Không tải được lịch và cảnh báo. Vui lòng tải lại dashboard.</p>}
    {data && data.lateCount > 0 && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-800"><FontAwesomeIcon icon={faTriangleExclamation} className="mr-2" />Có {data.lateCount} đơn quá hạn chưa ghi nhận thu hồi. <Link className="underline" href="/rentals">Xem xe đang thuê</Link></div>}
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="border-b border-slate-100 p-5"><h2 className="text-base font-bold"><FontAwesomeIcon icon={faCalendarDays} className="mr-2 text-indigo-600" />Lịch giao & nhận xe hôm nay</h2><p className="mt-1 text-xs text-slate-500">Giờ Việt Nam · Lịch giao là dự kiến; việc bàn giao chưa được xác nhận trên hệ thống.</p><div className="mt-4 inline-flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">{([ ["all", "Tất cả", data ? data.deliveryCount + data.returnCount : null], ["delivery", "Giao xe", data?.deliveryCount], ["return", "Nhận xe", data?.returnCount] ] as const).map(([key, label, count]) => <button type="button" key={key} onClick={() => setFilter(key)} className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${filter === key ? "bg-white text-indigo-700 shadow-sm" : "text-slate-600"}`}>{label} ({count ?? "—"})</button>)}</div></div>
      <div className="divide-y divide-slate-100">{events.map(event => <div key={`${event.kind}-${event.item.id}`} className="flex flex-wrap items-center justify-between gap-3 p-4"><div className="flex gap-4"><div className="w-14 shrink-0"><p className="font-bold text-slate-900">{time(event.at)}</p><p className="text-xs text-indigo-600">{event.kind === "delivery" ? "Giao xe" : "Nhận xe"}</p></div><div><p className="text-sm font-semibold">{event.item.modelName} <span className="font-normal text-slate-500">{event.item.licensePlate || "Chưa có biển số"}</span></p><p className="mt-1 text-xs text-slate-500">{event.item.customerName} · {event.item.phone}</p><p className="mt-2 text-xs text-slate-600"><FontAwesomeIcon icon={faLocationDot} className="mr-1 text-indigo-500" />{event.location}</p></div></div><div className="flex items-center gap-2">{event.kind === "return" && event.item.returned && <span className="text-xs font-medium text-emerald-700">Đã thu hồi</span>}<Link href={`/orders/${event.item.id}`} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-indigo-700">Xem đơn</Link></div></div>)}{events.length === 0 && <p className="p-5 text-sm text-slate-500">{data ? "Không có lịch phù hợp hôm nay." : failed ? "Chưa tải được lịch." : "Đang tải lịch..."}</p>}</div>{data && (data.deliveryCount > 100 || data.returnCount > 100) && <p className="p-4 text-xs text-slate-500">Hiển thị tối đa 100 lượt mỗi loại. Xem thêm tại danh sách đơn.</p>}</section>
    <div className="grid gap-4 lg:grid-cols-2"><AlertList title="Đơn sắp đến hạn trả" icon={faClock} count={data?.dueCount} rows={data?.dueItems} empty="Không có đơn đến hạn trong 24 giờ." /><AlertList title="Đơn quá hạn" icon={faTriangleExclamation} count={data?.lateCount} rows={data?.lateItems} empty="Không có đơn quá hạn." danger /></div>
  </div>;
}

function AlertList({ title, icon, count, rows, empty, danger = false }: { title: string; icon: typeof faClock; count?: number; rows?: Booking[]; empty: string; danger?: boolean }) {
  return <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"><div className="flex items-center justify-between gap-2 border-b border-slate-100 p-4"><h2 className="text-sm font-bold"><FontAwesomeIcon icon={icon} className={`mr-2 ${danger ? "text-rose-600" : "text-amber-600"}`} />{title} ({count ?? "—"})</h2><Link href="/rentals" className="text-xs font-semibold text-indigo-600">Xem tất cả →</Link></div><div className="overflow-x-auto rounded-xl border border-border"><table className="admin-data-table data-table w-full min-w-[470px] text-left text-xs"><thead ><tr><th className="px-3 py-2">Mã đơn</th><th className="px-3 py-2">Khách hàng</th><th className="px-3 py-2">Xe (Biển số)</th><th className="px-3 py-2">Hạn trả</th></tr></thead><tbody className="divide-y divide-slate-100">{rows?.map(item => <tr key={item.id}><td className="px-3 py-3"><Link href={`/orders/${item.id}`} className="font-bold text-indigo-700 hover:underline">{item.paymentReference}</Link></td><td className="px-3 py-3">{item.customerName}</td><td className="px-3 py-3">{item.modelName} ({item.licensePlate || "Chưa có biển số"})</td><td className="px-3 py-3"><span className={`whitespace-nowrap rounded-full px-2 py-1 font-semibold ${danger ? "bg-rose-50 text-rose-700" : "bg-amber-50 text-amber-700"}`}>{date(item.returnUtc)}</span></td></tr>)}{rows && rows.length === 0 && <tr><td colSpan={4} className="p-4 text-slate-500">{empty}</td></tr>}{!rows && <tr><td colSpan={4} className="p-4 text-slate-500">Chưa tải được dữ liệu.</td></tr>}</tbody></table></div></section>;
}
