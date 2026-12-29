"use client";
import { useSiteChangeRevision } from "@/lib/site-change";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faClipboardList, faEye, faHouse, faUser } from "@fortawesome/free-solid-svg-icons";
import messages from "@/messages/customer-auth.json";
import { formatVnd } from "@/lib/catalog/money";
import { bookingStatus } from "./booking-status";

const text = messages.vi;
type Booking = { id: string; paymentReference: string; modelName: string; pickupUtc: string; returnUtc: string; status: string; handedOver?: boolean; returned?: boolean; totalAmount: number };
type History = { items: Booking[]; hasNext: boolean };
const date = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
function status(booking: Booking) {
  return ({ Held: text.statusHeld, Confirmed: text.statusConfirmed, Handover: text.statusHandedOver, Returned: text.statusReturned, Cancelled: text.statusCancelled } as Record<string, string>)[bookingStatus(booking)] ?? text.statusOther;
}
function statusColor(booking: Booking) {
  return ({ Held: "bg-amber-100 text-amber-800", Confirmed: "bg-emerald-100 text-emerald-800", Handover: "bg-sky-100 text-sky-800", Returned: "bg-violet-100 text-violet-800" } as Record<string, string>)[bookingStatus(booking)] ?? "bg-rose-100 text-rose-800";
}
export function BookingHistory() {
  const [page, setPage] = useState(1);
  const siteRevision = useSiteChangeRevision();
  const [history, setHistory] = useState<History | null>(null);
  const [error, setError] = useState(false);
  const [loginRequired, setLoginRequired] = useState(false);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    const update = () => { if (document.visibilityState === "visible") setRefresh(value => value + 1); };
    const timer = window.setInterval(update, 30000);
    document.addEventListener("visibilitychange", update);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", update); };
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(`/api/customer/bookings?page=${page}`, { cache: "no-store", credentials: "same-origin", signal: controller.signal });
        if (response.status === 401) { if (!controller.signal.aborted) { setHistory(null); setError(false); setLoginRequired(true); } return; }
        if (!response.ok) throw new Error("history unavailable");
        const value: History = await response.json();
        if (!controller.signal.aborted) { setHistory(value); setError(false); setLoginRequired(false); }
      } catch { if (!controller.signal.aborted) { setHistory(null); setError(true); setLoginRequired(false); } }
    }
    void load();
    return () => controller.abort();
  }, [page, siteRevision, refresh]);
  return <section className="min-h-[650px] bg-[#fff9ee] px-4 py-8 sm:px-6 sm:py-10"><div className="mx-auto max-w-[1360px]">
    <p className="mb-6 text-sm text-[#536c77]"><Link href="/">{text.profileHome}</Link><span className="mx-2">/</span>{text.history}</p>
    <div className="grid items-start gap-5 lg:grid-cols-[240px_minmax(0,1fr)]">
      <nav aria-label={text.title} className="rounded-[24px] border border-[#dfebef] bg-white p-3 shadow-sm">
        <Link href="/tai-khoan" className="flex min-h-12 items-center gap-3 rounded-xl px-4 text-sm font-semibold text-[#405c68] hover:bg-[#f0f8f9]"><FontAwesomeIcon icon={faUser} className="w-5" aria-hidden="true" />{text.profileHeading}</Link>
        <Link href="/tai-khoan/don-dat-xe" aria-current="page" className="mt-1 flex min-h-12 items-center gap-3 rounded-xl bg-[#e4f5f7] px-4 text-sm font-bold text-[#005267]"><FontAwesomeIcon icon={faClipboardList} className="w-5" aria-hidden="true" />{text.history}</Link>
        <Link href="/" className="mt-1 flex min-h-12 items-center gap-3 rounded-xl px-4 text-sm font-semibold text-[#405c68] hover:bg-[#f0f8f9]"><FontAwesomeIcon icon={faHouse} className="w-5" aria-hidden="true" />{text.profileHome}</Link>
      </nav>
      <div className="min-w-0"><h1 className="flex items-center gap-3 text-xl font-extrabold text-[#123c50] sm:text-2xl"><FontAwesomeIcon icon={faClipboardList} className="text-[#087ea4]" aria-hidden="true" />{text.history}</h1>
        {!loginRequired && <p className="mt-2 text-sm text-[#536c77]">{text.historyDescription}</p>}
        {error && <p role="alert" className="mt-6 text-red-700">{text.historyError}</p>}
        {loginRequired && <div className="mt-6 rounded-2xl bg-white p-6"><p>{text.historyLoginRequired}</p><Link href="/tai-khoan" className="mt-4 inline-flex min-h-11 items-center justify-center rounded-full bg-[#005267] px-6 py-2 font-semibold text-white hover:bg-[#0a6c86]">{text.login}</Link></div>}
        {history && history.items.length === 0 && <p className="mt-6 rounded-2xl bg-white p-6 text-[#536c77]">{text.historyEmpty}</p>}
        {history && history.items.length > 0 && <div className="mt-6 overflow-x-auto rounded-2xl border border-[#dfebef] bg-white shadow-sm"><table className="w-full min-w-[720px] text-left text-sm"><thead className="bg-[#e4f2f6] text-[#123c50]"><tr>{[text.bookingCode, text.historyVehicle, text.pickup, text.return, text.total, text.historyStatus, text.detail].map(label => <th key={label} scope="col" className="px-4 py-4 font-bold">{label}</th>)}</tr></thead><tbody className="divide-y divide-[#e7eef0]">{history.items.map(item => <tr key={item.id} className="text-[#123c50]"><td className="px-4 py-4 font-bold text-red-600">{item.paymentReference}</td><td className="px-4 py-4 font-semibold">{item.modelName}</td><td className="whitespace-nowrap px-4 py-4">{date.format(new Date(item.pickupUtc))}</td><td className="whitespace-nowrap px-4 py-4">{date.format(new Date(item.returnUtc))}</td><td className="whitespace-nowrap px-4 py-4 font-bold text-red-600">{formatVnd(item.totalAmount.toFixed(2))}</td><td className="px-4 py-4"><span className={`inline-block whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${statusColor(item)}`}>{status(item)}</span></td><td className="px-4 py-4"><Link href={`/tai-khoan/don-dat-xe/${encodeURIComponent(item.id)}`} aria-label={`${text.detail} ${item.paymentReference}`} className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#087ea4] hover:bg-[#e4f5f7]"><FontAwesomeIcon icon={faEye} aria-hidden="true" /></Link></td></tr>)}</tbody></table></div>}
        {history && <div className="mt-6 flex gap-3"><button type="button" disabled={page === 1} onClick={() => setPage(page - 1)} className="rounded-lg border border-[#b8d9df] bg-white px-4 py-2 disabled:opacity-40">{text.previous}</button><button type="button" disabled={!history.hasNext} onClick={() => setPage(page + 1)} className="rounded-lg border border-[#b8d9df] bg-white px-4 py-2 disabled:opacity-40">{text.next}</button></div>}
      </div>
    </div>
  </div></section>;
}
