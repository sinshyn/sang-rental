"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import { faCoins, faCalendar, faUsers, faPercent, faMotorcycle, faCar, faClock, faTriangleExclamation, faFilter } from "@fortawesome/free-solid-svg-icons";
import { apiRequest } from "@/services/api-client";
import { DashboardSchedule } from "@/components/dashboard-schedule";
import { DashboardTopModels } from "@/components/dashboard-top-models";
import { DashboardRevenueYear } from "@/components/dashboard-revenue-year";
import { DashboardRevenueWeek } from "@/components/dashboard-revenue-week";

type Vehicle = { modelId: string; recordLifecycle: string; operationalStatus: string; rentalInProgress?: boolean };
type Revenue = { year: number; monthly: { month: number; amount: number }[]; daily: { date: string; amount: number }[]; categories: { categoryId: string; name: string; amount: number }[] };
type ModelCategory = { modelId: string | null; categoryId: string; categoryName: string };
type ScheduleCounts = { dueCount: number; lateCount: number };
type TodayCounts = { newBookings: number; newCustomers: number };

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
  const [revenue, setRevenue] = useState<Revenue | null>(null);
  const [revenueFailed, setRevenueFailed] = useState(false);
  const [today, setToday] = useState<TodayCounts | null>(null);
  const [todayFailed, setTodayFailed] = useState(false);
  const [categories, setCategories] = useState<ModelCategory[] | null>(null);
  const [schedule, setSchedule] = useState<ScheduleCounts | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    const load = () => {
      void Promise.all([loadFleet(), apiRequest<ScheduleCounts>("/api/admin/dashboard/schedule")]).then(([vehicles, counts]) => { if (active) { setFleet(vehicles); setSchedule(counts); setFailed(false); } }).catch(() => { if (active) { setFleet(null); setSchedule(null); setFailed(true); } });
    };
    const loadCategories = () => { void apiRequest<ModelCategory[]>("/api/admin/dashboard/model-categories").then(value => { if (active) setCategories(value); }).catch(() => { if (active) setCategories(null); }); };
    const loadRevenue = () => { void apiRequest<Revenue>("/api/admin/dashboard/revenue").then(value => { if (active) { setRevenue(value); setRevenueFailed(false); } }).catch(() => { if (active) { setRevenue(null); setRevenueFailed(true); } }); };
    const loadToday = () => { void apiRequest<TodayCounts>("/api/admin/dashboard/today").then(value => { if (active) { setToday(value); setTodayFailed(false); } }).catch(() => { if (active) { setToday(null); setTodayFailed(true); } }); };
    loadToday(); const todayTimer = window.setInterval(loadToday, 60000);
    loadRevenue(); const revenueTimer = window.setInterval(loadRevenue, 60000);
    loadCategories();
    load(); const timer = window.setInterval(load, 60000);
    return () => { active = false; window.clearInterval(timer); window.clearInterval(revenueTimer); window.clearInterval(todayTimer); };
  }, []);
  const active = fleet?.filter(v => v.recordLifecycle === "Active");
  const rented = active?.filter(v => v.operationalStatus === "Rented" || v.operationalStatus === "Ready" && v.rentalInProgress).length;
  const ready = active?.filter(v => v.operationalStatus === "Ready" && !v.rentalInProgress).length;
  const occupancy = active?.length && rented !== undefined ? Math.round(rented / active.length * 1000) / 10 : null;
  const date = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date());
  return <div className="space-y-4 text-[#101831]">
    <div className="flex flex-wrap items-start justify-between gap-4"><div><h1 className="text-2xl font-bold tracking-tight text-[#0b1128]">Dashboard</h1><p className="text-sm text-slate-500">Tổng quan hoạt động cho thuê xe tại SangRental</p></div><div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold shadow-sm"><FontAwesomeIcon icon={faCalendar} className="mr-2 text-slate-700" />Hôm nay <span className="ml-5 font-normal text-slate-600">{date}</span></div></div>
    {failed && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">Không tải được dữ liệu đội xe hoặc lịch. Vui lòng tải lại trang.</p>}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Metric icon={faCoins} title="Doanh thu hôm nay" value={revenue?.daily.length ? `${revenue.daily[revenue.daily.length - 1].amount.toLocaleString("vi-VN")} ₫` : "—"} detail={revenueFailed ? "Không tải được dữ liệu" : revenue ? "Tiền thu đã xác minh; chưa trừ hoàn tiền" : "Đang tải dữ liệu..."} tint="border-violet-200 bg-violet-50" iconTint="bg-violet-200 text-violet-700" />
      <Link href="/orders" className="rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"><Metric icon={faCalendar} title="Đơn thuê mới" value={today ? today.newBookings.toLocaleString("vi-VN") : "—"} detail={todayFailed ? "Không tải được dữ liệu" : today ? "Đơn tạo hôm nay, gồm đơn đã hủy" : "Đang tải dữ liệu..."} tint="border-blue-200 bg-blue-50" iconTint="bg-blue-100 text-blue-600" /></Link>
      <Link href="/customers" className="rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"><Metric icon={faUsers} title="Khách hàng mới" value={today ? today.newCustomers.toLocaleString("vi-VN") : "—"} detail={todayFailed ? "Không tải được dữ liệu" : today ? "Tài khoản khách tạo hôm nay" : "Đang tải dữ liệu..."} tint="border-emerald-200 bg-emerald-50" iconTint="bg-emerald-100 text-emerald-600" /></Link>
      <Metric icon={faPercent} title="Tỷ lệ lấp đầy xe" value={occupancy === null ? "—" : `${occupancy.toLocaleString("vi-VN")}%`} detail={active && rented !== undefined ? `Đang thuê: ${rented} / ${active.length} xe` : "Chưa tải được dữ liệu"} tint="border-amber-200 bg-amber-50" iconTint="bg-amber-100 text-amber-600" />
    </div>
    <div className="grid gap-4 xl:grid-cols-12"><section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-5"><h2 className="text-base font-bold">Tình trạng đội xe ({active?.length ?? "—"} xe)</h2><div className="mt-5 flex h-4 overflow-hidden rounded-full bg-slate-100">{active && active.length > 0 && <><span className="bg-emerald-500" style={{ width: `${(rented ?? 0) / active.length * 100}%` }} /><span className="bg-blue-400" style={{ width: `${(ready ?? 0) / active.length * 100}%` }} /></>}</div><div className="mt-6 grid grid-cols-2 gap-4 text-center sm:grid-cols-4">{([ [faMotorcycle, "Xe đang cho thuê", rented, "bg-emerald-100 text-emerald-600"], [faCar, "Xe sẵn sàng", ready, "bg-blue-100 text-blue-600"], [faClock, "Sắp đến hạn trả", schedule?.dueCount, "bg-amber-100 text-amber-600"], [faTriangleExclamation, "Quá hạn", schedule?.lateCount, "bg-rose-100 text-rose-600"] ] as const).map(([icon, label, count, color]) => <div key={label}><span className={`mx-auto flex h-11 w-11 items-center justify-center rounded-xl ${color}`}><FontAwesomeIcon icon={icon} /></span><p className="mt-2 text-xs">{label}</p><p className="mt-1 text-xl font-bold">{count ?? "—"}</p></div>)}</div><p className="mt-4 text-xs text-slate-500">Sắp đến hạn và quá hạn là số đơn, không cộng vào tổng xe.</p></section><DashboardRevenueYear year={revenue?.year} monthly={revenue?.monthly} failed={revenueFailed} /></div>
    <div className="grid gap-4 xl:grid-cols-12"><div className="min-w-0 xl:col-span-3"><RevenueChart title="Cơ cấu doanh thu theo loại xe (30 ngày)" items={revenue?.categories.map(x => ({ label: x.name, amount: x.amount }))} failed={revenueFailed} /></div><div className="min-w-0 xl:col-span-4"><DashboardRevenueWeek daily={revenue?.daily} failed={revenueFailed} /></div><div className="min-w-0 xl:col-span-5"><CategoryUtilization fleet={fleet} categories={categories} /></div></div>
    <div className="grid items-start gap-4 xl:grid-cols-12"><DashboardSchedule /><div className="min-w-0 xl:col-span-3"><DashboardTopModels /></div></div>
  </div>;
}

function Metric({ icon, title, value, detail, tint, iconTint }: { icon: typeof faCoins; title: string; value: string; detail: string; tint: string; iconTint: string }) {
  return <div className={`flex min-h-28 items-center gap-4 rounded-xl border p-4 ${tint}`}><span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-xl ${iconTint}`}><FontAwesomeIcon icon={icon} /></span><div><p className="text-xs font-semibold">{title}</p><p className="mt-2 text-2xl font-bold">{value}</p><p className="mt-1 text-xs text-slate-500">{detail}</p></div></div>;
}

function RevenueChart({ title, items, failed, className = "" }: { title: string; items?: { label: string; amount: number }[]; failed: boolean; className?: string }) {
  const max = Math.max(0, ...(items?.map(item => item.amount) ?? []));
  return <section className={`rounded-xl border border-slate-200 bg-white p-5 shadow-sm ${className}`}><h2 className="text-base font-bold">{title}</h2><p className="mt-1 text-xs text-slate-500">Tiền đã thu và xác minh theo ngày thanh toán; chưa trừ hoàn tiền.</p>{failed ? <p role="alert" className="mt-5 text-sm text-rose-700">Không tải được dữ liệu doanh thu.</p> : !items ? <p className="mt-5 text-sm text-slate-500">Đang tải dữ liệu...</p> : max === 0 ? <p className="mt-5 text-sm text-slate-500">Chưa có khoản thu đã xác minh trong kỳ.</p> : <ul className="mt-4 space-y-2">{items.map((item, index) => <li key={`${item.label}-${index}`}><div className="flex justify-between gap-3 text-xs"><span>{item.label}</span><span>{item.amount.toLocaleString("vi-VN")} ₫</span></div><div className="mt-1 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-sky-500" style={{ width: `${item.amount / max * 100}%` }} /></div></li>)}</ul>}</section>;
}

function CategoryUtilization({ fleet, categories }: { fleet: Vehicle[] | null; categories: ModelCategory[] | null }) {
  const [selectedCategory, setSelectedCategory] = useState("");
  const chartId = useId().replace(/:/g, "");
  const groups = new Map<string, { name: string; total: number; rented: number }>();
  if (fleet && categories) {
    const models = new Map(categories.map(item => [item.modelId, item]));
    for (const category of categories) {
      if (!groups.has(category.categoryId)) groups.set(category.categoryId, { name: category.categoryName, total: 0, rented: 0 });
    }
    for (const vehicle of fleet.filter(item => item.recordLifecycle === "Active")) {
      const category = models.get(vehicle.modelId);
      const key = category?.categoryId ?? "unknown";
      const group = groups.get(key) ?? { name: category?.categoryName ?? "Chưa xác định", total: 0, rented: 0 };
      group.total++;
      if (vehicle.operationalStatus === "Rented" || vehicle.operationalStatus === "Ready" && vehicle.rentalInProgress) group.rented++;
      groups.set(key, group);
    }
  }
  const allEntries = Array.from(groups.entries()).sort((a, b) => (b[1].total ? b[1].rented / b[1].total : 0) - (a[1].total ? a[1].rented / a[1].total : 0) || a[1].name.localeCompare(b[1].name, "vi"));
  const entries = allEntries.filter(([id]) => !selectedCategory || id === selectedCategory);
  const total = entries.reduce((sum, [, group]) => sum + group.total, 0);
  const rented = entries.reduce((sum, [, group]) => sum + group.rented, 0);
  const colors = ["#2860e2", "#159e94", "#7064e5", "#f47c28", "#f1a51b", "#9360e7", "#25ad80"];
  const segments = entries.map(([id, group], index) => {
    const color = colors[allEntries.findIndex(([categoryId]) => categoryId === id) % colors.length];
    return { id, ...group, color, gradient: `${chartId}-${index}` };
  });
  const percent = (value: number) => value.toLocaleString("vi-VN", { maximumFractionDigits: 1 });
  return <section className="@container min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="text-base font-bold text-slate-900">Tỷ lệ sử dụng xe theo danh mục</h2><p className="mt-1 text-xs text-slate-500">Xe đang thuê / xe đang hoạt động, tại thời điểm hiện tại.</p></div><div className="flex items-center gap-3">{fleet && categories && <span className="rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-600">Tổng: {total} xe</span>}<label className="relative flex h-11 w-11 items-center justify-center rounded-lg border border-slate-300 text-slate-600 shadow-sm"><FontAwesomeIcon icon={faFilter} aria-hidden="true" /><select aria-label="Lọc danh mục xe" value={selectedCategory} onChange={event => setSelectedCategory(event.target.value)} className="absolute inset-0 h-full w-full cursor-pointer opacity-0 focus-visible:opacity-100"><option value="">Tất cả danh mục</option>{allEntries.map(([id, group]) => <option key={id} value={id}>{group.name}</option>)}</select></label></div></div>
    {!fleet || !categories ? <p className="mt-5 text-sm text-slate-500">Chưa tải được dữ liệu danh mục và đội xe.</p> : entries.length === 0 ? <p className="mt-5 text-sm text-slate-500">Chưa có danh mục xe.</p> : <>
      <div className="mt-5 grid items-center gap-5 @md:grid-cols-2">
        <div className="relative mx-auto aspect-square w-full max-w-[230px]"><div className="h-full w-full drop-shadow-[0_8px_8px_rgba(37,99,235,0.18)]" aria-hidden="true">{total > 0 ? <ResponsiveContainer width="100%" height="100%"><PieChart><defs>{segments.map(segment => <linearGradient key={segment.id} id={segment.gradient} x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor={segment.color} stopOpacity="0.72" /><stop offset="100%" stopColor={segment.color} /></linearGradient>)}</defs><Pie data={segments} dataKey="total" startAngle={90} endAngle={-270} innerRadius="65%" outerRadius="96%" paddingAngle={segments.length > 1 ? 2 : 0} cornerRadius={5} stroke="none" isAnimationActive={false}>{segments.map(segment => <Cell key={segment.id} fill={`url(#${segment.gradient})`} />)}</Pie></PieChart></ResponsiveContainer> : <div className="absolute inset-[2%] rounded-full border-[30px] border-slate-100" />}</div><div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center"><span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Đang hoạt động</span><strong className="mt-1 text-xl text-slate-900">{rented} / {total} xe</strong><span className="mt-2 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-700">Tỷ lệ: {total ? `${percent(rented / total * 100)}%` : "—"}</span></div></div>
        <ul className="w-full min-w-0 divide-y divide-slate-200">{segments.map(segment => <li key={segment.id} className="flex items-center justify-between gap-3 py-2.5 text-sm"><span className="flex min-w-0 items-center gap-3"><span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: segment.color }} /><span>{segment.name}</span></span><span className={`shrink-0 text-right ${segment.rented ? "text-slate-900" : "text-slate-500"}`}>{segment.rented}/{segment.total} xe · <strong>{segment.total ? `${percent(segment.rented / segment.total * 100)}%` : "—"}</strong></span></li>)}</ul>
      </div><p className="mt-4 text-xs text-slate-500">Biểu đồ thể hiện cơ cấu xe đang hoạt động theo danh mục.</p>
    </>}
  </section>;
}
