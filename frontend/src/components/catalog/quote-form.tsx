"use client";

import { useState } from "react";
import { formatVnd } from "@/lib/catalog/money";
import { eligibleVouchersFirst } from "@/lib/catalog/voucher-selection";
import pricingMessages from "@/messages/pricing.json";

const text = pricingMessages.vi;

type Voucher = { code: string; groupName: string; percent: number; minimumDays: number; eligible: boolean; unavailableReason: string | null; remainingChargeableDays: string };
type Quote = { dailyRate: string; chargeableDays: number; rentalAmount: string; discountAmount: string; totalAmount: string; vouchers: Voucher[]; selectedCodes: string[] };

export function QuoteForm({ code }: { code: string }) {
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("Other");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function calculate(selected: string[]) {
    if (!start || !end) { setMessage(text.needDates); return; }
    const startAt = `${start}:00+07:00`, endAt = `${end}:00+07:00`;
    if (!Number.isFinite(Date.parse(startAt)) || !Number.isFinite(Date.parse(endAt)) || Date.parse(endAt) <= Date.parse(startAt)) {
      setMessage(text.invalidDates); return;
    }
    const params = new URLSearchParams({ start: startAt, end: endAt, paymentMethod });
    selected.forEach(item => params.append("voucher", item));
    setBusy(true); setMessage("");
    try {
      const response = await fetch(`/api/catalog/${encodeURIComponent(code)}/quote?${params}`, { cache: "no-store" });
      if (!response.ok) { setQuote(null); setMessage(text.quoteFailed); return; }
      setQuote(await response.json() as Quote);
    } catch { setQuote(null); setMessage(text.connectionFailed); }
    finally { setBusy(false); }
  }
  function choose(voucher: Voucher) {
    if (!quote) return;
    if (!voucher.eligible) {
      if (voucher.unavailableReason === "minimum_days") setMessage(text.minimumDays.replace("{code}", voucher.code).replace("{min}", String(voucher.minimumDays)).replace("{remaining}", voucher.remainingChargeableDays));
      else if (voucher.unavailableReason === "usage_limit") setMessage(text.usageLimit);
      else setMessage(voucher.unavailableReason === "customer_unverified" ? text.customerUnverified : text.onlineRequired);
      return;
    }
    const wasSelected = quote.selectedCodes.includes(voucher.code);
    const sameGroup = new Set(quote.vouchers.filter(x => x.groupName.toLocaleLowerCase("vi") === voucher.groupName.toLocaleLowerCase("vi")).map(x => x.code));
    const selected = quote.selectedCodes.filter(x => !sameGroup.has(x));
    if (!wasSelected) selected.push(voucher.code);
    void calculate(selected);
  }
  return <section className="mt-8 rounded-2xl border border-border bg-white p-5" aria-labelledby="quote-heading">
    <h2 id="quote-heading" className="text-lg font-semibold">{text.title}</h2>
    <p className="mt-2 text-sm text-muted-foreground">{text.explanation}</p>
    <div className="mt-4 grid gap-3"><label>{text.pickup} <input type="datetime-local" value={start} disabled={busy} onChange={e => { setStart(e.target.value); setQuote(null); }} className="mt-1 block w-full rounded-lg border p-2" /></label>
      <label>{text.return} <input type="datetime-local" value={end} disabled={busy} onChange={e => { setEnd(e.target.value); setQuote(null); }} className="mt-1 block w-full rounded-lg border p-2" /></label>
      <label>{text.payment} <select value={paymentMethod} disabled={busy} onChange={e => { setPaymentMethod(e.target.value); setQuote(null); }} className="mt-1 block w-full rounded-lg border p-2"><option value="Other">{text.other}</option><option value="Online">{text.online}</option></select></label>
      {paymentMethod === "Online" && <p className="text-sm text-muted-foreground">{text.onlineHint}</p>}
      <button type="button" onClick={() => void calculate([])} disabled={busy} className="rounded-lg bg-primary px-4 py-3 font-semibold text-primary-foreground disabled:opacity-60">{busy ? text.loading : text.calculate}</button></div>
    {message && <p role="status" className="mt-3 text-sm text-red-700">{message}</p>}
    {quote && <div className="mt-5" aria-live="polite"><p>{text.days}: <strong>{quote.chargeableDays}</strong></p><p>{text.rental}: <strong>{formatVnd(quote.rentalAmount)}</strong></p><p>{text.discount}: <strong>{formatVnd(quote.discountAmount)}</strong></p><p className="mt-2 text-lg font-bold">{text.total}: {formatVnd(quote.totalAmount)}</p>
      {quote.vouchers.length > 0 && <div className="mt-5"><h3 className="font-semibold">{text.selectVoucher}</h3><p className="text-sm text-muted-foreground">{text.onePerGroup}</p><div className="mt-3 flex flex-wrap gap-2">{eligibleVouchersFirst(quote.vouchers).map(v => <button key={v.code} type="button" disabled={busy} aria-pressed={quote.selectedCodes.includes(v.code)} onClick={() => choose(v)} className={`rounded-lg border px-3 py-2 text-sm ${quote.selectedCodes.includes(v.code) ? "border-primary bg-primary text-white" : v.eligible ? "border-primary font-semibold text-primary" : "border-gray-300 text-gray-500"}`}>{v.code} · {v.percent}%</button>)}</div></div>}
    </div>}
  </section>;
}
