"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft, faPrint, faMotorcycle, faCreditCard, faUser, faLocationDot, faFlag, faCheck, faClock, faHouse } from "@fortawesome/free-solid-svg-icons";
import { catalogMediaUrl } from "@/lib/catalog/media";
import { formatVnd } from "@/lib/catalog/money";
import { useSiteChangeRevision } from "@/lib/site-change";
import messages from "@/messages/customer-auth.json";
import { bookingStatus } from "./booking-status";
import "./customer-booking-detail.css";

type Booking = { paymentReference: string; customerName: string; phone: string; email: string | null; createdAtUtc: string; paidAtUtc: string | null; handedOverAtUtc: string | null; returnedAtUtc: string | null; pickupUtc: string; returnUtc: string; pickupLocation: string; returnLocation: string; status: string; handedOver: boolean; returned: boolean; modelName: string; colorName: string | null; licensePlate: string | null; imageId: string | null; imageFileName: string | null; dailyRate: number; chargeableDays: number; rentalAmount: number; discountAmount: number; deliveryFee: number; totalAmount: number; dueNow: number; dueAtPickup: number; paymentChoice: string; verifiedAmount: number | null };
const t = messages.vi;
const date = (value: string) => new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(value));
const money = (value: number) => formatVnd(value.toFixed(2));

export function CustomerBookingDetail({ id }: { id: string }) {
  const [booking, setBooking] = useState<Booking | null>(null);
  const [error, setError] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const revision = useSiteChangeRevision();
  useEffect(() => {
    const update = () => { if (document.visibilityState === "visible") setRefresh(value => value + 1); };
    const timer = window.setInterval(update, 30000);
    document.addEventListener("visibilitychange", update);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", update); };
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/customer/bookings/${encodeURIComponent(id)}`, { cache: "no-store", credentials: "same-origin", signal: controller.signal })
      .then(response => { if (!response.ok) throw new Error("Booking unavailable"); return response.json() as Promise<Booking>; })
      .then(value => { if (!controller.signal.aborted) { setBooking(value); setError(false); } })
      .catch(() => { if (!controller.signal.aborted) { setBooking(null); setError(true); } });
    return () => controller.abort();
  }, [id, revision, refresh]);
  const state = booking ? bookingStatus(booking) : "";
  const label = ({ Held: t.statusHeld, Confirmed: t.statusConfirmed, Handover: t.statusHandedOver, Returned: t.statusReturned, Cancelled: t.statusCancelled } as Record<string, string>)[state] ?? t.statusOther;
  const imageUrl = booking?.imageId && booking.imageFileName ? catalogMediaUrl(booking.imageId, booking.imageFileName) : null;
  const card = "rounded-2xl border border-[#dfebef] bg-white p-5 shadow-sm";
  return <div className="customer-order-detail min-h-screen bg-[#fff9ee] px-4 py-8 text-[#123c50]"><div className="mx-auto max-w-6xl space-y-5">
    <div className="order-actions flex flex-wrap items-center justify-between gap-4"><Link href="/tai-khoan/don-dat-xe" className="font-semibold text-[#087ea4]"><FontAwesomeIcon icon={faArrowLeft} aria-hidden="true" /> {t.history}</Link><button type="button" onClick={() => window.print()} disabled={!booking} className="rounded-lg bg-[#087ea4] px-5 py-3 font-semibold text-white disabled:opacity-50"><FontAwesomeIcon icon={faPrint} aria-hidden="true" /> {t.printOrder}</button></div>
    {error ? <p role="alert">{t.detailError}</p> : !booking ? <p role="status">{t.detailLoading}</p> : <>
      <header className="flex flex-wrap items-center gap-3"><h1 className="text-2xl font-bold">{t.detailTitle} #{booking.paymentReference}</h1><span className="rounded-full bg-[#e4f5f7] px-3 py-1 text-sm font-semibold">{label}</span><span className="text-sm">{date(booking.createdAtUtc)}</span></header>
      <section aria-label={t.historyStatus} className={`${card} customer-order-progress ${state === "Cancelled" ? "is-cancelled" : ""}`}>
        {[
          { title: t.orderCreated, detail: date(booking.createdAtUtc), done: true, icon: faCheck },
          { title: t.statusConfirmed, detail: ["Confirmed", "Handover", "Returned"].includes(state) ? booking.paidAtUtc ? date(booking.paidAtUtc) : t.progressTimeUnavailable : state === "Cancelled" ? t.progressCancelled : t.progressWaiting, done: ["Confirmed", "Handover", "Returned"].includes(state), icon: faCheck },
          { title: t.statusHandedOver, detail: booking.handedOver ? booking.handedOverAtUtc ? date(booking.handedOverAtUtc) : t.progressTimeUnavailable : state === "Cancelled" ? t.progressCancelled : `${t.progressExpected} ${date(booking.pickupUtc)}`, done: booking.handedOver, icon: faClock },
          { title: t.statusReturned, detail: booking.returned ? booking.returnedAtUtc ? date(booking.returnedAtUtc) : t.progressTimeUnavailable : state === "Cancelled" ? t.progressCancelled : `${t.progressExpected} ${date(booking.returnUtc)}`, done: booking.returned, icon: faHouse },
        ].map(step => <div key={step.title} className={`customer-order-step ${step.done ? "is-done" : ""}`}><span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${step.done ? "bg-[#4f46e5] text-white" : "bg-slate-100 text-slate-400"}`}><FontAwesomeIcon icon={step.icon} aria-hidden="true" /></span><div><strong className="text-sm">{step.title}</strong><p className="text-xs text-slate-500">{step.detail}</p></div></div>)}
      </section>
      <div className="grid gap-5 md:grid-cols-2"><section className={card}><h2 className="mb-4 text-lg font-bold"><FontAwesomeIcon icon={faMotorcycle} aria-hidden="true" className="text-[#5546f3]" /> {t.tripTitle}</h2><div className="flex items-center gap-4 rounded-xl bg-slate-50 p-3">{imageUrl && <Image src={imageUrl} alt={booking.modelName} width={120} height={90} unoptimized className="h-20 w-28 object-contain" />}<div><strong>{booking.modelName}</strong><p>{t.plate}: {booking.licensePlate || t.unavailable}</p><p>{t.color}: {booking.colorName || t.unavailable}</p></div></div><div className="mt-4 grid gap-3 sm:grid-cols-2"><div className="rounded-xl bg-slate-50 p-4"><strong className="text-[#00865f]"><FontAwesomeIcon icon={faLocationDot} aria-hidden="true" /> {t.pickup}</strong><p>{date(booking.pickupUtc)}</p><p>{booking.pickupLocation}</p></div><div className="rounded-xl bg-slate-50 p-4"><strong className="text-[#ed2224]"><FontAwesomeIcon icon={faFlag} aria-hidden="true" /> {t.return}</strong><p>{date(booking.returnUtc)}</p><p>{booking.returnLocation}</p></div></div></section>
      <section className={card}><h2 className="mb-4 text-lg font-bold"><FontAwesomeIcon icon={faCreditCard} aria-hidden="true" className="text-[#5546f3]" /> {t.paymentTitle}</h2><dl className="space-y-3"><div className="flex justify-between gap-4"><dt>{t.rentalAmount} (<span className="font-bold text-[#00865f]">{money(booking.dailyRate)}</span> × <span className="font-bold text-[#ed2224]">{booking.chargeableDays}</span> {t.day})</dt><dd>{money(booking.rentalAmount)}</dd></div><div className="flex justify-between gap-4"><dt>{t.discountAmount}</dt><dd className="text-[#00a879]">−{money(booking.discountAmount)}</dd></div><div className="flex justify-between gap-4"><dt>{t.deliveryFee}</dt><dd>{money(booking.deliveryFee)}</dd></div><div className="flex justify-between gap-4 border-t border-slate-200 pt-3 font-bold"><dt>{t.total}</dt><dd className="text-lg text-[#5546f3]">{money(booking.totalAmount)}</dd></div></dl><dl className="mt-4 grid grid-cols-2 gap-4 rounded-xl border border-[#d6dcff] bg-[#f3f4ff] p-4 text-sm"><div><dt>{t.paymentChoice}</dt><dd className="font-bold">{booking.paymentChoice === "Full" ? t.paymentFull : booking.paymentChoice === "Advance" ? t.paymentAdvance : t.unavailable}</dd></div><div><dt>{t.paid}</dt><dd className="font-bold">{booking.verifiedAmount === null ? t.paymentReview : money(booking.verifiedAmount)}</dd></div><div><dt>{t.dueNow}</dt><dd className="font-bold">{money(booking.dueNow)}</dd></div><div><dt>{t.dueAtPickup}</dt><dd className="font-bold text-[#ed2224]">{money(booking.dueAtPickup)}</dd></div></dl></section></div>
      <section className={card}><h2 className="mb-3 text-lg font-bold"><FontAwesomeIcon icon={faUser} aria-hidden="true" /> {t.customerTitle}</h2><strong>{booking.customerName}</strong><p>{booking.phone}</p><p>{booking.email || "—"}</p></section>
    </>}
  </div></div>;
}
