"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type MonthlyRevenue = { month: number; amount: number };

const money = (amount: number) => `${amount.toLocaleString("vi-VN")} ₫`;

export function DashboardRevenueYear({ year, monthly, failed }: { year?: number; monthly?: MonthlyRevenue[]; failed: boolean }) {
  const total = monthly?.reduce((sum, item) => sum + item.amount, 0);
  return <section className="min-w-0 rounded-xl border border-slate-200 bg-white shadow-sm xl:col-span-7">
    <div className="border-b border-slate-200 px-5 py-4">
      <div className="flex flex-wrap items-center gap-3"><h2 className="text-base font-bold">Doanh thu{year ? ` (${year})` : ""}</h2>{total !== undefined && <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold text-sky-800">Tổng: {money(total)}</span>}</div>
      <p className="mt-1 text-xs text-slate-500">Tiền đã thu và xác minh theo ngày thanh toán; chưa trừ hoàn tiền.</p>
    </div>
    {failed ? <p role="alert" className="p-5 text-sm text-rose-700">Không tải được dữ liệu doanh thu.</p> : !monthly ? <p className="p-5 text-sm text-slate-500">Đang tải dữ liệu...</p> : <div className="p-4 sm:p-5">
      <div className="mb-4 flex justify-end"><span className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600">Theo tháng</span></div>
      <div className="h-64 w-full sm:h-80" role="img" aria-label={`Biểu đồ doanh thu theo tháng năm ${year ?? "hiện tại"}. ${monthly.map(item => `Tháng ${item.month}: ${money(item.amount)}`).join("; ")}`}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={monthly} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
            <defs><linearGradient id="dashboard-revenue-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#6366f1" stopOpacity={0.3} /><stop offset="100%" stopColor="#6366f1" stopOpacity={0.02} /></linearGradient><linearGradient id="dashboard-revenue-line" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#3b82f6" /><stop offset="100%" stopColor="#6366f1" /></linearGradient></defs>
            <CartesianGrid stroke="#e2e8f0" strokeDasharray="4 4" />
            <XAxis dataKey="month" tickFormatter={month => `T${month}`} tickLine={false} axisLine={{ stroke: "#cbd5e1" }} tick={{ fill: "#64748b", fontSize: 12 }} />
            <YAxis width={80} tickFormatter={value => money(Number(value))} tickLine={false} axisLine={false} tick={{ fill: "#64748b", fontSize: 11 }} domain={[0, "auto"]} />
            <Tooltip formatter={value => [money(Number(value)), "Doanh thu"]} labelFormatter={label => `Tháng ${label}`} contentStyle={{ borderRadius: 10, borderColor: "#e2e8f0", boxShadow: "0 8px 20px #0f172a1a" }} />
            <Area type="monotone" dataKey="amount" stroke="url(#dashboard-revenue-line)" strokeWidth={3} fill="url(#dashboard-revenue-fill)" dot={{ r: 4, fill: "#4f7de8", stroke: "#fff", strokeWidth: 2 }} activeDot={{ r: 6, stroke: "#fff", strokeWidth: 2 }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>}
  </section>;
}
