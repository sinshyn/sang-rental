"use client";

import Image from "next/image";
import { useRef, useState, type FormEvent } from "react";
import { formatVnd } from "@/lib/catalog/money";
import messages from "@/messages/booking.json";

const text = messages.vi;
const field = "mt-2 block min-h-11 w-full rounded-xl border border-[#bec8ce] bg-white px-3 py-2 text-[#123c50]";
type RequestBody = { requestId: string; modelCode: string; customerName: string; phone: string; email: string; pickupLocation: string;
  returnLocation: string; pickup: string; return: string; paymentChoice: string; voucherCodes: string[] };
type BookingResult = { status: string; expiresAtUtc: string; rentalAmount: number; discountAmount: number; deliveryFee: number;
  totalAmount: number; dueNow: number; dueAtPickup: number; paymentReference: string; qrUrl: string | null };
type VoucherOption = { code: string; groupName: string; percent: number; eligible: boolean };

export function BookingForm({ code }: { code: string }) {
  const [pending, setPending] = useState<RequestBody | null>(null);
  const [result, setResult] = useState<BookingResult | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [voucherInput, setVoucherInput] = useState("");
  const [voucherOptions, setVoucherOptions] = useState<VoucherOption[]>([]);
  const [voucherMessage, setVoucherMessage] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const lock = useRef(false);
  async function send(request: RequestBody) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError("");
    try {
      const response = await fetch("/api/booking-submit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(request) });
      if (response.ok) { setResult(await response.json() as BookingResult); setPending(request); }
      else if (response.status >= 500) { setPending(request); setError(text.pending); }
      else { setPending(null); setResult(null); setError(text.unavailable); }
    } catch { setPending(request); setError(text.pending); }
    finally { lock.current = false; setBusy(false); }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy || pending) return;
    const form = new FormData(event.currentTarget);
    const value = (key: string) => String(form.get(key) ?? "").trim();
    const pickup = `${value("pickup")}:00+07:00`, dropoff = `${value("return")}:00+07:00`;
    if (!Number.isFinite(Date.parse(pickup)) || !Number.isFinite(Date.parse(dropoff))
      || Date.parse(pickup) <= Date.now() || Date.parse(dropoff) <= Date.parse(pickup)) { setError(text.invalidDates); return; }
    void send({ requestId: crypto.randomUUID(), modelCode: code, customerName: value("customerName"), phone: value("phone"), email: value("email"),
      pickupLocation: value("pickupLocation"), returnLocation: value("returnLocation"), pickup, return: dropoff,
      paymentChoice: value("paymentChoice"), voucherCodes: value("vouchers").split(",").map(code => code.trim().toUpperCase()).filter(Boolean) });
  }
  const money = (value: number) => formatVnd(value.toFixed(2));
  async function loadVouchers() {
    if (!formRef.current) return;
    const form = new FormData(formRef.current);
    const pickup = String(form.get("pickup") ?? ""), dropoff = String(form.get("return") ?? "");
    if (!pickup || !dropoff || Date.parse(`${dropoff}:00+07:00`) <= Date.parse(`${pickup}:00+07:00`)) {
      setVoucherMessage(text.invalidDates); return;
    }
    const query = new URLSearchParams({ start: `${pickup}:00+07:00`, end: `${dropoff}:00+07:00`, paymentMethod: "Online" });
    setBusy(true); setVoucherMessage("");
    try {
      const response = await fetch(`/api/catalog/${encodeURIComponent(code)}/quote?${query}`, { cache: "no-store" });
      if (!response.ok) throw new Error();
      const quote = await response.json() as { vouchers: VoucherOption[] };
      setVoucherOptions(quote.vouchers);
      if (!quote.vouchers.length) setVoucherMessage(text.noVouchers);
    } catch { setVoucherOptions([]); setVoucherMessage(text.voucherLoadError); }
    finally { setBusy(false); }
  }
  function selectVoucher(option: VoucherOption) {
    const selected = voucherInput.split(",").map(code => code.trim().toUpperCase()).filter(Boolean);
    const sameGroup = new Set(voucherOptions.filter(item => item.groupName.toLowerCase() === option.groupName.toLowerCase()).map(item => item.code));
    const next = selected.filter(code => !sameGroup.has(code));
    if (!selected.includes(option.code)) next.push(option.code);
    setVoucherInput(next.join(", "));
  }
  return <div className="rounded-2xl border border-[#bec8ce] bg-white p-6 shadow-sm">
    <p className="mb-5 text-sm text-[#3f484e]">{text.notice}</p>
    {!pending && <form ref={formRef} onSubmit={submit} className="grid gap-4 sm:grid-cols-2" aria-busy={busy}>
      <label>{text.name}<input className={field} name="customerName" required minLength={2} maxLength={150} autoComplete="name" /></label>
      <label>{text.phone}<input className={field} name="phone" type="tel" required pattern="\+?[0-9 ()-]{8,25}" autoComplete="tel" /></label>
      <label>{text.email}<input className={field} name="email" type="email" required maxLength={254} autoComplete="email" /></label>
      <label>{text.pickup}<input className={field} name="pickup" type="datetime-local" required onChange={() => setVoucherOptions([])} /></label>
      <label>{text.return}<input className={field} name="return" type="datetime-local" required onChange={() => setVoucherOptions([])} /></label>
      <label>{text.pickupLocation}<input className={field} name="pickupLocation" required maxLength={500} /></label>
      <label>{text.returnLocation}<input className={field} name="returnLocation" required maxLength={500} /></label>
      <div className="sm:col-span-2"><label>{text.vouchers}<input className={field} name="vouchers" maxLength={500} value={voucherInput} onChange={e => setVoucherInput(e.target.value)} aria-describedby="voucher-help" /></label><span id="voucher-help" className="mt-1 block text-sm text-muted-foreground">{text.voucherHelp}</span>
        <button type="button" disabled={busy} onClick={() => void loadVouchers()} className="mt-2 rounded-lg border border-[#087ea4] px-3 py-2 text-sm font-semibold text-[#087ea4] disabled:opacity-60">{text.showVouchers}</button>
        {voucherMessage && <p role="status" className="mt-2 text-sm">{voucherMessage}</p>}
        <div className="mt-2 flex flex-wrap gap-2">{voucherOptions.map(option => <button type="button" key={option.code} disabled={!option.eligible || busy} aria-pressed={voucherInput.split(",").some(code => code.trim().toUpperCase() === option.code)} onClick={() => selectVoucher(option)} className="rounded-lg border border-[#087ea4] px-3 py-2 text-sm text-[#087ea4] aria-pressed:bg-[#087ea4] aria-pressed:text-white disabled:opacity-50">{option.code} · {option.percent}%</button>)}</div>
      </div>
      <label className="sm:col-span-2">{text.payment}<select className={field} name="paymentChoice"><option value="Full">{text.full}</option><option value="Advance">{text.advance}</option></select></label>
      <button disabled={busy} className="min-h-12 rounded-xl bg-[#087ea4] px-5 font-bold text-white disabled:opacity-60 sm:col-span-2">{busy ? text.sending : text.submit}</button>
    </form>}
    {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
    {result && <div className="mt-5 space-y-2" aria-live="polite">
      <p className="font-bold">{result.status === "Confirmed" ? text.confirmed : result.status === "Expired" ? text.expired : text.held}</p>
      <p>{text.rental}: {money(result.rentalAmount)}</p><p>{text.discount}: {money(result.discountAmount)}</p>
      <p>{text.delivery}: {money(result.deliveryFee)}</p><p>{text.total}: {money(result.totalAmount)}</p>
      <p>{text.dueNow}: {money(result.dueNow)}</p><p>{text.dueAtPickup}: {money(result.dueAtPickup)}</p>
      <p>{text.expires}: {new Date(result.expiresAtUtc.endsWith("Z") ? result.expiresAtUtc : `${result.expiresAtUtc}Z`).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}</p>
      {result.qrUrl && <><p>{text.reference}: <strong>{result.paymentReference}</strong></p><Image unoptimized src={result.qrUrl} width={320} height={320} alt={text.qr} /></>}
    </div>}
    {pending && <button type="button" disabled={busy} onClick={() => void send(pending)} className="mt-5 min-h-12 rounded-xl border border-[#087ea4] px-5 font-bold text-[#087ea4] disabled:opacity-60">{busy ? text.sending : result ? text.refresh : text.retry}</button>}
  </div>;
}
