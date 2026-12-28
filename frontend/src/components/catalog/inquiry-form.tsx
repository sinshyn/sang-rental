"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowRight, faLocationDot, faMotorcycle, faPhone, faUser, faCommentDots, faPaperPlane } from "@fortawesome/free-solid-svg-icons";
import type { CatalogCategory } from "@/lib/catalog/types";
import { NotificationService } from "@/lib/notification-service";
import messages from "@/messages/inquiry.json";

type Inquiry = { id: string; customerName: string; phone: string; vehicleInterest: string; pickupLocation: string; note: string };
const text = messages.vi;
const inputClass = "mt-2 h-12 w-full rounded-xl border border-[#dce9f3] bg-[#eaf3fb] px-4 text-sm font-normal text-[#123c50] outline-none focus:border-[#087ea4] focus:ring-2 focus:ring-[#087ea4]/20 disabled:opacity-60";

export function InquiryForm({ categories }: { categories: CatalogCategory[] }) {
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
  return <section id="tu-van" className="min-w-0 rounded-3xl border border-[#d5e6ed] bg-white p-5 shadow-sm sm:p-8" aria-labelledby="inquiry-title">
    <form ref={form} onSubmit={submit} className="grid min-w-0 content-start gap-5 sm:grid-cols-2" aria-busy={busy}>
      <div className="mb-2 sm:col-span-2"><h2 id="inquiry-title" className="!text-xl font-bold !leading-snug text-[#123c50] sm:!text-2xl">{text.title}</h2><span aria-hidden="true" className="mt-3 block h-1 w-12 rounded-full bg-[#16b8b0]" /></div>
      <label className="text-sm font-semibold text-[#123c50]"><FontAwesomeIcon icon={faUser} aria-hidden="true" className="mr-2 text-[#087ea4]" />{text.name} *<input name="customerName" placeholder={text.namePlaceholder} required minLength={2} maxLength={150} autoComplete="name" disabled={disabled} className={inputClass} /></label>
      <label className="text-sm font-semibold text-[#123c50]"><FontAwesomeIcon icon={faPhone} aria-hidden="true" className="mr-2 text-[#087ea4]" />{text.phone} *<input name="phone" placeholder={text.phonePlaceholder} type="tel" required minLength={8} maxLength={25} pattern="\+?[0-9 ()-]{8,25}" autoComplete="tel" disabled={disabled} className={inputClass} /></label>
      <label className="text-sm font-semibold text-[#123c50]"><FontAwesomeIcon icon={faMotorcycle} aria-hidden="true" className="mr-2 text-[#087ea4]" />{text.vehicle}<select name="vehicleInterest" value={interest} onChange={event => setInterest(event.target.value)} disabled={disabled} className={inputClass}><option value="">{text.choose}</option>{specificInterest && <option value={specificInterest}>{specificInterest}</option>}{categories.map(c => <option key={c.code} value={c.name}>{c.name}</option>)}</select></label>
      <label className="text-sm font-semibold text-[#123c50]"><FontAwesomeIcon icon={faLocationDot} aria-hidden="true" className="mr-2 text-[#087ea4]" />{text.pickup}<input name="pickupLocation" placeholder={text.pickupPlaceholder} maxLength={500} disabled={disabled} className={inputClass} /></label>
      <label className="text-sm font-semibold text-[#123c50] sm:col-span-2"><FontAwesomeIcon icon={faCommentDots} aria-hidden="true" className="mr-2 text-[#087ea4]" />{text.note}<textarea name="note" placeholder={text.notePlaceholder} maxLength={1000} rows={3} disabled={disabled} className={`${inputClass} h-auto py-3`} /></label>
      {error && <p role="alert" className="text-sm text-red-700 sm:col-span-2">{error}</p>}
      <button type={pending ? "button" : "submit"} disabled={busy} onClick={pending ? () => void send(pending) : undefined} className="inline-flex h-14 items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-[#087e98] to-[#00647e] px-5 font-bold text-white shadow-lg hover:brightness-95 disabled:opacity-60 sm:col-span-2"><FontAwesomeIcon icon={faPaperPlane} aria-hidden="true" />{busy ? text.sending : pending ? text.retry : text.send}<FontAwesomeIcon icon={faArrowRight} aria-hidden="true" /></button>
    </form></section>;
}
