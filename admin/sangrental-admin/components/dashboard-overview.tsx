"use client";

import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCoins, faCalendarDays, faUsers, faPercent, faMotorcycle, faCar, faClock, faTriangleExclamation } from "@fortawesome/free-solid-svg-icons";
import { apiRequest } from "@/services/api-client";
import { DashboardSchedule } from "@/components/dashboard-schedule";
import { DashboardTopModels } from "@/components/dashboard-top-models";

type Vehicle = { recordLifecycle: string; operationalStatus: string; rentalInProgress?: boolean };
type ScheduleCounts = { dueCount: number; lateCount: number };

async function loadFleet() {
  const result: Vehicle[] = [];
  for (let page = 1; page <= 20; page++) {
    const rows = await apiRequest<Vehicle[]>(`/api/admin/fleet/vehicles?page=${page}&pageSize=100&includeNext=true`);
    if (rows.some(v => v.recordLifecycle === "Active" && v.operationalStatus === "Ready" && v.rentalInProgress === undefined)) throw new Error("fleet_status_unavailable");
    result.push(...rows.slice(0, 100));
    if (rows.length <= 100) return result;
  }
  throw new Error("fleet_limit");
}

export function DashboardOverview() {
  const [fleet, setFleet] = useState<Vehicle[] | null>(null);
  const [schedule, setSchedule] = useState<ScheduleCounts | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    const load = () => {
      void Promise.all([loadFleet(), apiRequest<ScheduleCounts>("/api/admin/dashboard/schedule")]).then(([vehicles, counts]) => { if (active) { setFleet(vehicles); setSchedule(counts); setFailed(false); } }).catch(() => { if (active) { setFleet(null); setSchedule(null); setFailed(true); } });
    };
    load(); const timer = window.setInterval(load, 60000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);
  const active = fleet?.filter(v => v.recordLifecycle === "Active");
  const rented = active?.filter(v => v.operationalStatus === "Rented" || v.operationalStatus === "Ready" && v.rentalInProgress).length;
  const ready = active?.filter(v => v.operationalStatus === "Ready" && !v.rentalInProgress).length;
  const occupancy = active?.length && rented !== undefined ? Math.round(rented / active.length * 1000) / 10 : null;
  const date = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date());
  return <div className="space-y-4 text-[#101831]">
    <div className="flex flex-wrap items-start justify-between gap-4"><div><h1 className="text-2xl font-bold tracking-tight text-[#0b1128]">Dashboard</h1><p className="text-sm text-slate-500">Tổng quan hoạt động cho thuê xe tại SangRental</p></div><div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold shadow-sm"><FontAwesomeIcon icon={faCalendarDays} className="mr-2 text-slate-700" />Hôm nay <span className="ml-5 font-normal text-slate-600">{date}</span></div></div>
    {failed && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">Không tải được dữ liệu đội xe hoặc lịch. Vui lòng tải lại trang.</p>}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Metric icon={faCoins} title="Doanh thu hôm nay" value="—" detail="Chưa kết nối dữ liệu doanh thu" tint="border-violet-200 bg-violet-50" iconTint="bg-violet-200 text-violet-700" />
      <Metric icon={faCalendarDays} title="Đơn thuê mới" value="—" detail="Chưa kết nối thống kê hôm nay" tint="border-blue-200 bg-blue-50" iconTint="bg-blue-100 text-blue-600" />
      <Metric icon={faUsers} title="Khách hàng mới" value="—" detail="Chưa kết nối thống kê hôm nay" tint="border-emerald-200 bg-emerald-50" iconTint="bg-emerald-100 text-emerald-600" />
      <Metric icon={faPercent} title="Tỷ lệ lấp đầy xe" value={occupancy === null ? "—" : `${occupancy.toLocaleString("vi-VN")}%`} detail={active && rented !== undefined ? `Đang thuê: ${rented} / ${active.length} xe` : "Chưa tải được dữ liệu"} tint="border-amber-200 bg-amber-50" iconTint="bg-amber-100 text-amber-600" />
    </div>
    <div className="grid gap-4 xl:grid-cols-12"><section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-5"><h2 className="text-base font-bold">Tình trạng đội xe ({active?.length ?? "—"} xe)</h2><div className="mt-5 flex h-4 overflow-hidden rounded-full bg-slate-100">{active && active.length > 0 && <><span className="bg-emerald-500" style={{ width: `${(rented ?? 0) / active.length * 100}%` }} /><span className="bg-blue-400" style={{ width: `${(ready ?? 0) / active.length * 100}%` }} /></>}</div><div className="mt-6 grid grid-cols-2 gap-4 text-center sm:grid-cols-4">{([ [faMotorcycle, "Xe đang cho thuê", rented, "bg-emerald-100 text-emerald-600"], [faCar, "Xe sẵn sàng", ready, "bg-blue-100 text-blue-600"], [faClock, "Sắp đến hạn trả", schedule?.dueCount, "bg-amber-100 text-amber-600"], [faTriangleExclamation, "Quá hạn", schedule?.lateCount, "bg-rose-100 text-rose-600"] ] as const).map(([icon, label, count, color]) => <div key={label}><span className={`mx-auto flex h-11 w-11 items-center justify-center rounded-xl ${color}`}><FontAwesomeIcon icon={icon} /></span><p className="mt-2 text-xs">{label}</p><p className="mt-1 text-xl font-bold">{count ?? "—"}</p></div>)}</div><p className="mt-4 text-xs text-slate-500">Sắp đến hạn và quá hạn là số đơn, không cộng vào tổng xe.</p></section><Chart title="Doanh thu" subtitle="Chưa kết nối dữ liệu doanh thu" className="xl:col-span-7" /></div>
    <div className="grid gap-4 xl:grid-cols-3"><Chart title="Cơ cấu doanh thu theo loại xe (30 ngày)" subtitle="Chưa kết nối dữ liệu doanh thu" donut /><Chart title="Doanh thu 7 ngày gần nhất" subtitle="Chưa kết nối dữ liệu doanh thu" /><Chart title="Tỷ lệ sử dụng xe theo danh mục" subtitle="Chưa kết nối dữ liệu theo danh mục" /></div>
    <div className="grid items-start gap-4 xl:grid-cols-12"><DashboardSchedule /><div className="xl:col-span-5"><DashboardTopModels /></div></div>
  </div>;
}

function Metric({ icon, title, value, detail, tint, iconTint }: { icon: typeof faCoins; title: string; value: string; detail: string; tint: string; iconTint: string }) {
  return <div className={`flex min-h-28 items-center gap-4 rounded-xl border p-4 ${tint}`}><span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-xl ${iconTint}`}><FontAwesomeIcon icon={icon} /></span><div><p className="text-xs font-semibold">{title}</p><p className="mt-2 text-2xl font-bold">{value}</p><p className="mt-1 text-xs text-slate-500">{detail}</p></div></div>;
}

function Chart({ title, subtitle, className = "", donut = false }: { title: string; subtitle: string; className?: string; donut?: boolean }) {
  return <section className={`rounded-xl border border-slate-200 bg-white p-5 shadow-sm ${className}`}><h2 className="text-base font-bold">{title}</h2><div className="flex h-40 items-center justify-center gap-5 text-center text-xs text-slate-400">{donut && <div className="h-28 w-28 shrink-0 rounded-full border-[18px] border-slate-100" />}<p>{subtitle}</p></div></section>;
}
