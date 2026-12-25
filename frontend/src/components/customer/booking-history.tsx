"use client";

import { useEffect, useState } from "react";
import messages from "@/messages/customer-auth.json";
import { formatVnd } from "@/lib/catalog/money";

const text = messages.vi;
type Booking = { id: string; paymentReference: string; modelName: string; pickupUtc: string; returnUtc: string; status: string; totalAmount: number };
type History = { items: Booking[]; hasNext: boolean };
const date = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
function status(value: string) {
  return ({ Held: text.statusHeld, Expired: text.statusExpired, Confirmed: text.statusConfirmed, Cancelled: text.statusCancelled } as Record<string, string>)[value] ?? text.statusOther;
}
export function BookingHistory() {
  const [page, setPage] = useState(1);
  const [history, setHistory] = useState<History | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(`/api/customer/bookings?page=${page}`, { cache: "no-store", credentials: "same-origin", signal: controller.signal });
        if (!response.ok) throw new Error("history unavailable");
        const value: History = await response.json();
        setHistory(value); setError(false);
      } catch { if (!controller.signal.aborted) { setHistory(null); setError(true); } }
    }
    void load();
    return () => controller.abort();
  }, [page]);
  return <section className="mx-auto max-w-4xl px-4 py-12"><h1 className="text-3xl font-bold text-[#123c50]">{text.history}</h1><p className="mt-3 text-slate-600">{text.historyDescription}</p>
    {error && <p role="alert" className="mt-6 text-red-700">{text.historyError}</p>}
    {history && history.items.length === 0 && <p className="mt-6">{text.historyEmpty}</p>}
    <div className="mt-6 grid gap-4">{history?.items.map(item => <article key={item.id} className="rounded-2xl bg-white p-5 shadow-sm"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-bold">{item.modelName}</h2><span className="rounded-full bg-[#e9f5ff] px-3 py-1 text-sm font-semibold">{status(item.status)}</span></div><p className="mt-3 text-sm">{text.bookingCode}: {item.paymentReference}</p><p className="mt-3 text-sm">{text.pickup}: {date.format(new Date(item.pickupUtc))}</p><p className="mt-1 text-sm">{text.return}: {date.format(new Date(item.returnUtc))}</p><p className="mt-3 font-semibold">{text.total}: {formatVnd(item.totalAmount.toFixed(2))}</p></article>)}</div>
    {history && <div className="mt-6 flex gap-3"><button type="button" disabled={page === 1} onClick={() => setPage(page - 1)} className="rounded-lg border px-4 py-2 disabled:opacity-40">{text.previous}</button><button type="button" disabled={!history.hasNext} onClick={() => setPage(page + 1)} className="rounded-lg border px-4 py-2 disabled:opacity-40">{text.next}</button></div>}
  </section>;
}
