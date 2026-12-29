"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type DailyRevenue = { date: string; amount: number };
const money = (amount: number) => `${amount.toLocaleString("vi-VN")} ₫`;

export function DashboardRevenueWeek({ daily, failed }: { daily?: DailyRevenue[]; failed: boolean }) {
  const total = daily?.reduce((sum, day) => sum + day.amount, 0);
  return <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <h2 className="text-base font-bold">Doanh thu 7 ngày gần nhất</h2>
      {total !== undefined && <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold text-sky-800">Tổng: {money(total)}</span>}
    </div>
    <p className="mt-1 text-xs text-slate-500">Tiền đã thu và xác minh theo ngày thanh toán; chưa trừ hoàn tiền.</p>
    {failed ? <p role="alert" className="mt-5 text-sm text-rose-700">Không tải được dữ liệu doanh thu.</p> : !daily ? <p className="mt-5 text-sm text-slate-500">Đang tải dữ liệu...</p> : <div className="mt-5 h-64 w-full" role="img" aria-label={`Biểu đồ doanh thu bảy ngày. ${daily.map(day => `Ngày ${day.date.slice(8, 10)}/${day.date.slice(5, 7)}: ${money(day.amount)}`).join("; ")}`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={daily} margin={{ top: 10, right: 2, left: 0, bottom: 0 }}>
          <defs><linearGradient id="dashboard-revenue-week-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2563eb" /><stop offset="100%" stopColor="#38bdf8" /></linearGradient></defs>
          <CartesianGrid vertical={false} stroke="#e2e8f0" strokeDasharray="4 4" />
          <XAxis dataKey="date" interval={0} tickFormatter={date => `${String(date).slice(8, 10)}/${String(date).slice(5, 7)}`} tickLine={false} axisLine={{ stroke: "#cbd5e1" }} tick={{ fill: "#64748b", fontSize: 10 }} />
          <YAxis width={75} tickFormatter={value => money(Number(value))} tickLine={false} axisLine={false} tick={{ fill: "#64748b", fontSize: 10 }} domain={[0, "auto"]} />
          <Tooltip formatter={value => [money(Number(value)), "Doanh thu"]} labelFormatter={label => `Ngày ${String(label).slice(8, 10)}/${String(label).slice(5, 7)}`} contentStyle={{ borderRadius: 10, borderColor: "#e2e8f0", boxShadow: "0 8px 20px #0f172a1a" }} />
          <Bar dataKey="amount" fill="url(#dashboard-revenue-week-fill)" radius={[6, 6, 0, 0]} maxBarSize={42} />
        </BarChart>
      </ResponsiveContainer>
    </div>}
  </section>;
}
