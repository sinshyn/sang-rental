"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowRight, faLocationDot, faMotorcycle, faPhone, faUser, faCommentDots, faHeadset } from "@fortawesome/free-solid-svg-icons";
import type { CatalogCategory } from "@/lib/catalog/types";
import { NotificationService } from "@/lib/notification-service";
import messages from "@/messages/inquiry.json";

type Inquiry = { id: string; customerName: string; phone: string; vehicleInterest: string; pickupLocation: string; note: string };
const text = messages.vi;
const inputClass = "mt-2 h-12 w-full rounded-xl border border-transparent bg-[#e9f5ff] px-4 text-sm text-[#123c50] outline-none focus:border-[#087ea4] focus:ring-2 focus:ring-[#087ea4]/20 disabled:opacity-60";

export function InquiryForm({ categories, hotline }: { categories: CatalogCategory[]; hotline: string }) {
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<Inquiry | null>(null);
  const [error, setError] = useState("");
  const [interest, setInterest] = useState("");
  const [specificInterest, setSpecificInterest] = useState("");
  const lock = useRef(false);
  const form = useRef<HTMLFormElement>(null);
  const urlSelectionApplied = useRef(false);
  useEffect(() => {
    function choose(categoryCode: unknown, modelName: unknown) {
      if (busy || pending || typeof categoryCode !== "string" || typeof modelName !== "string") return;
      const category = categories.find(item => item.code === categoryCode);
      const name = modelName.trim().slice(0, 120);
      if (!category || !name) return;
      const value = `${category.name} - ${name}`.slice(0, 200);
      setSpecificInterest(value);
      setInterest(value);
    }
    if (!urlSelectionApplied.current && categories.length > 0) {
      const params = new URLSearchParams(window.location.search);
      choose(params.get("inquiryCategory"), params.get("inquiryModel"));
      urlSelectionApplied.current = true;
    }
    function handleSelection(event: Event) {
      const detail = (event as CustomEvent<{ categoryCode?: unknown; modelName?: unknown }>).detail;
      choose(detail?.categoryCode, detail?.modelName);
    }
    window.addEventListener("sangrental:inquiry-selection", handleSelection);
    return () => window.removeEventListener("sangrental:inquiry-selection", handleSelection);
  }, [categories, busy, pending]);
  async function send(data: Inquiry) {
    if (lock.current) return; lock.current = true; setBusy(true); setError("");
    try {
      const response = await fetch("/api/inquiry-submit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      if (response.ok) { setPending(null); setInterest(""); setSpecificInterest(""); form.current?.reset(); await NotificationService.success("ready"); }
      else if ([400, 413, 422].includes(response.status)) { setPending(null); setError(text.invalid); }
      else { setPending(data); setError(text.pending); }
    } catch { setPending(data); setError(text.pending); }
    finally { lock.current = false; setBusy(false); }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (pending || busy) return;
    const data = new FormData(event.currentTarget);
    const value = (key: string) => String(data.get(key) ?? "").trim();
    void send({ id: crypto.randomUUID(), customerName: value("customerName"), phone: value("phone"), vehicleInterest: value("vehicleInterest"), pickupLocation: value("pickupLocation"), note: value("note") });
  }
  const disabled = busy || pending !== null;
  return <section id="tu-van" className="bg-[#f5faff] px-4 py-8 sm:px-8 sm:py-12 lg:px-12" aria-labelledby="inquiry-title"><div className="mx-auto grid max-w-7xl overflow-hidden rounded-3xl bg-white shadow-xl lg:grid-cols-[0.85fr_1.15fr]">
    <div className="flex flex-col justify-center bg-gradient-to-br from-[#087ea4] to-[#087e88] p-4 text-white sm:p-8 lg:p-12"><span className="mb-4 inline-flex w-fit items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold"><FontAwesomeIcon icon={faCommentDots} aria-hidden="true" /> SangRental</span><h2 id="inquiry-title" className="text-2xl font-bold leading-tight sm:text-4xl">{text.title}</h2><p className="mt-5 max-w-md leading-7 text-white/90">{text.description}</p><p className="mt-6 border-t border-white/25 pt-5 text-sm text-white/90">{text.notice}</p>{hotline && <a className="mt-6 inline-flex items-center gap-3 text-lg font-semibold" href={`tel:${hotline}`}><FontAwesomeIcon icon={faHeadset} aria-hidden="true" /><span><span className="block text-xs font-normal">{text.hotline}</span>{hotline}</span></a>}</div>
    <form ref={form} onSubmit={submit} className="grid min-w-0 gap-4 p-4 sm:grid-cols-2 sm:p-8 lg:p-12" aria-busy={busy}>
      <label className="text-sm font-semibold"><FontAwesomeIcon icon={faUser} aria-hidden="true" className="mr-2 text-[#087ea4]" />{text.name} *<input name="customerName" required minLength={2} maxLength={150} autoComplete="name" disabled={disabled} className={inputClass} /></label>
      <label className="text-sm font-semibold"><FontAwesomeIcon icon={faPhone} aria-hidden="true" className="mr-2 text-[#087ea4]" />{text.phone} *<input name="phone" type="tel" required minLength={8} maxLength={25} pattern="\+?[0-9 ()-]{8,25}" autoComplete="tel" disabled={disabled} className={inputClass} /></label>
      <label className="text-sm font-semibold"><FontAwesomeIcon icon={faMotorcycle} aria-hidden="true" className="mr-2 text-[#087ea4]" />{text.vehicle}<select name="vehicleInterest" value={interest} onChange={event => setInterest(event.target.value)} disabled={disabled} className={inputClass}><option value="">{text.choose}</option>{specificInterest && <option value={specificInterest}>{specificInterest}</option>}{categories.map(c => <option key={c.code} value={c.name}>{c.name}</option>)}</select></label>
      <label className="text-sm font-semibold"><FontAwesomeIcon icon={faLocationDot} aria-hidden="true" className="mr-2 text-[#087ea4]" />{text.pickup}<input name="pickupLocation" maxLength={500} disabled={disabled} className={inputClass} /></label>
      <label className="text-sm font-semibold sm:col-span-2"><FontAwesomeIcon icon={faCommentDots} aria-hidden="true" className="mr-2 text-[#087ea4]" />{text.note}<textarea name="note" maxLength={1000} rows={3} disabled={disabled} className={`${inputClass} h-auto py-3`} /></label>
      {error && <p role="alert" className="text-sm text-red-700 sm:col-span-2">{error}</p>}
      <button type={pending ? "button" : "submit"} disabled={busy} onClick={pending ? () => void send(pending) : undefined} className="inline-flex h-12 items-center justify-center gap-3 rounded-xl bg-[#087ea4] px-5 font-bold text-white hover:bg-[#066b8c] disabled:opacity-60 sm:col-span-2">{busy ? text.sending : pending ? text.retry : text.send}<FontAwesomeIcon icon={faArrowRight} aria-hidden="true" /></button>
    </form></div></section>;
}
