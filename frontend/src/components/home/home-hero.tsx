"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowRight, faCar, faMotorcycle, faLocationDot, faCalendarDays, faCircleCheck, faClock, faTag } from "@fortawesome/free-solid-svg-icons";
import messages from "@/messages/home-hero.json";
import bookingMessages from "@/messages/booking.json";
import pricingMessages from "@/messages/pricing.json";
import { formatVnd } from "@/lib/catalog/money";
import type { CatalogModelCard } from "@/lib/catalog/types";

type Quote = { dailyRate: string; chargeableDays: number; totalAmount: string; vouchers: { code: string; groupName: string; percent: number; eligible: boolean }[] };
function DateField({ label, value, onChange, className }: { label: string; value: string; onChange: (value: string) => void; className: string }) {
  const [draft, setDraft] = useState("");
  function updateDraft(raw: string) {
    const digits = raw.replace(/\D/g, "").slice(0, 8);
    setDraft([digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join("/"));
    if (digits.length !== 8) { onChange(""); return; }
    const day = Number(digits.slice(0, 2)), month = Number(digits.slice(2, 4)), year = Number(digits.slice(4));
    const date = new Date(0);
    date.setUTCFullYear(year, month - 1, day);
    if (year < 1 || date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) { onChange(""); return; }
    onChange(`${digits.slice(4)}-${digits.slice(2, 4)}-${digits.slice(0, 2)}`);
  }
  return <div className="relative min-w-0 rounded-xl focus-within:outline-2 focus-within:outline-[#087ea4]"><label><span className="sr-only">{label} - {bookingMessages.vi.day}</span><input type="text" inputMode="numeric" placeholder="dd/mm/yyyy" value={draft} onChange={event => updateDraft(event.target.value)} className={`${className} !py-1.5 pr-10`} /></label><span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[#123c50]"><FontAwesomeIcon icon={faCalendarDays} /></span><input type="date" aria-label={`${label} - ${bookingMessages.vi.day}`} value={value} onChange={event => { const next = event.target.value; onChange(next); setDraft(next ? `${next.slice(8, 10)}/${next.slice(5, 7)}/${next.slice(0, 4)}` : ""); }} className="absolute inset-y-0 right-0 w-10 cursor-pointer opacity-0" /></div>;
}
export function HomeHero({ models }: { models: CatalogModelCard[] }) {
  const t = messages.vi;
  const [family, setFamily] = useState<"Motorcycle" | "Car">("Motorcycle");
  const [model, setModel] = useState("");
  const [startDate, setStartDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endDate, setEndDate] = useState("");
  const [endTime, setEndTime] = useState("");
  const start = startDate && startTime ? `${startDate}T${startTime}` : "";
  const end = endDate && endTime ? `${endDate}T${endTime}` : "";
  const [locations, setLocations] = useState<string[] | null>(null);
  const [locationFailed, setLocationFailed] = useState(false);
  const [location, setLocation] = useState("");
  const [result, setResult] = useState<{ key: string; quote: Quote | null } | null>(null);
  const key = `${model}|${start}|${end}`;
  const valid = Boolean(model && start && end && Date.parse(`${end}:00+07:00`) > Date.parse(`${start}:00+07:00`));
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/booking-locations", { signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error();
      const data: unknown = await response.json();
      if (!Array.isArray(data) || !data.every(item => typeof item === "string")) throw new Error();
      setLocations(data);
    }).catch(() => { if (!controller.signal.aborted) setLocationFailed(true); });
    return () => controller.abort();
  }, []);
  useEffect(() => {
    if (!valid) return;
    const controller = new AbortController();
    const query = new URLSearchParams({ start: `${start}:00+07:00`, end: `${end}:00+07:00`, paymentMethod: "Online" });
    fetch(`/api/catalog/${encodeURIComponent(model)}/quote?${query}`, { signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error();
      const data: Quote = await response.json();
      if (typeof data.totalAmount !== "string" || typeof data.dailyRate !== "string" || typeof data.chargeableDays !== "number" || !Array.isArray(data.vouchers)) throw new Error();
      setResult({ key, quote: data });
    }).catch(() => { if (!controller.signal.aborted) setResult({ key, quote: null }); });
    return () => controller.abort();
  }, [model, start, end, key, valid]);
  const current = valid && result?.key === key ? result : null;
  const inputClass = "min-w-0 max-w-full w-full rounded-xl border border-[#cfdee8] bg-white px-3 py-2 text-sm text-[#123c50] focus-visible:outline-2 focus-visible:outline-[#087ea4]";
  const selectedModel = models.find(item => item.code === model);
  const durationMinutes = valid ? Math.floor((Date.parse(`${end}:00+07:00`) - Date.parse(`${start}:00+07:00`)) / 60000) : 0;
  const days = Math.floor(durationMinutes / 1440);
  const hours = Math.floor((durationMinutes % 1440) / 60);
  const minutes = durationMinutes % 60;
  const duration = [days && `${days} ${t.durationDay}`, hours && `${hours} ${t.durationHour}`, minutes && `${minutes} ${t.durationMinute}`].filter(Boolean).join(" ");
  const money = (amount: string) => formatVnd(amount).replace(/ VND$/, " đ");
  const step = (number: number, label: string) => <div className="mb-1 flex items-center gap-2 text-sm font-bold text-[#123c50]"><span aria-hidden="true" className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0994a1] text-xs text-white">{number}</span>{label}</div>;
  return <section className="home-reference-hero relative overflow-hidden border-b border-[#bfc8cd] bg-[#f1f4f6]"><div className="absolute inset-0 bg-gradient-to-r from-[#f7fafc]/80 via-[#f7fafc]/60 to-[#f7fafc]/10" /><div className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 items-center gap-6 px-4 py-8 sm:px-6 sm:py-12 lg:grid-cols-12 lg:gap-8 lg:py-16">
    <div className="flex flex-col items-start gap-4 lg:col-span-7 lg:gap-6"><span className="inline-flex items-center gap-1 rounded-full border border-[#bfc8cd] bg-white px-3 py-1 text-xs font-semibold text-[#005267]"><FontAwesomeIcon icon={faLocationDot} aria-hidden="true" /> {t.tag}</span><h1 className="type-hero text-[32px] font-extrabold leading-[38px] tracking-tight text-[#181c1e] md:text-[52px] md:leading-[60px]">{t.title}</h1><p className="max-w-prose text-base leading-6 text-[#3f484c]">{t.description}</p><div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:gap-4"><a href="#doi-xe" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#005267] px-3 py-3 text-center text-sm sm:px-6 font-semibold text-white"><FontAwesomeIcon icon={faMotorcycle} aria-hidden="true" />{t.discover}</a><a href="#uu-dai" className="inline-flex min-h-12 items-center justify-center rounded-full border border-[#bfc8cd] bg-white px-3 py-3 text-center text-sm sm:px-6 font-semibold text-[#005267]">{t.offersLink}</a></div></div>
    <aside className="flex min-w-0 flex-col gap-2.5 rounded-[28px] border border-[#d5e6ed] bg-white p-4 shadow-xl sm:p-5 lg:col-span-5">
      <div className="flex items-center gap-3 border-b border-[#e3eef2] pb-2"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#007989] text-xl text-white shadow-md"><FontAwesomeIcon icon={faCalendarDays} aria-hidden="true" /></span><div><h2 className="text-xl font-extrabold text-[#123c50] sm:text-2xl">{t.quickTitle}</h2><p className="mt-1 text-sm text-[#3f484c]">{t.quickIntro}</p></div></div>
      <div>{step(1, t.familyLabel)}<div role="group" aria-label={t.familyLabel} className="grid grid-cols-2 gap-2">{([["Motorcycle", t.motorcycle, faMotorcycle], ["Car", t.car, faCar]] as const).map(([value, label, icon]) => <button key={value} type="button" aria-pressed={family === value} onClick={() => { setFamily(value); setModel(""); }} className={`flex min-h-11 min-w-0 items-center justify-center gap-2 rounded-full border px-3 py-2 text-sm font-bold ${family === value ? "border-[#007989] bg-[#007989] text-white shadow-md" : "border-[#cfdee8] bg-[#f5f9fb] text-[#123c50]"}`}><FontAwesomeIcon icon={icon} aria-hidden="true" />{label}{family === value && <FontAwesomeIcon icon={faCircleCheck} aria-hidden="true" />}</button>)}</div></div>
      <div>{step(2, t.modelLabel)}<label className="block"><span className="sr-only">{t.modelLabel}</span><select className={inputClass} value={model} onChange={event => setModel(event.target.value)}><option value="">{t.modelPlaceholder}</option>{models.filter(item => item.family === family).map(item => <option key={item.code} value={item.code}>{item.displayName}</option>)}</select></label></div>
      <div>{step(3, t.rentalTime)}<div className="grid min-w-0 grid-cols-1 gap-2 min-[400px]:grid-cols-2">{([{ label: t.pickupLabel, date: startDate, time: startTime, setDate: setStartDate, setTime: setStartTime, tone: "border-[#9ddfe2] bg-[#effbfb]" }, { label: t.returnLabel, date: endDate, time: endTime, setDate: setEndDate, setTime: setEndTime, tone: "border-[#ffcc9d] bg-[#fff8f0]" }] as const).map(field => <fieldset key={field.label} className={`min-w-0 rounded-xl border p-2 ${field.tone}`}><legend className="sr-only">{field.label}</legend><div className="mb-1 flex items-center gap-2 text-xs font-bold text-[#123c50]"><FontAwesomeIcon icon={faCalendarDays} aria-hidden="true" className="text-[#008d99]" />{field.label}</div><DateField label={field.label} value={field.date} onChange={field.setDate} className={inputClass} /><label className="mt-1 block min-w-0"><span className="sr-only">{field.label} - {bookingMessages.vi.hour}</span><select className={`${inputClass} !py-1.5`} value={field.time} onChange={event => field.setTime(event.target.value)}><option value="">{bookingMessages.vi.chooseHour}</option>{Array.from({ length: 96 }, (_, index) => { const value = `${String(Math.floor(index / 4)).padStart(2, "0")}:${["00", "15", "30", "45"][index % 4]}`; return <option key={value} value={value}>{value}</option>; })}</select></label></fieldset>)}</div>{valid && <p className="mt-1 rounded-xl bg-[#eaf8e6] px-3 py-1 text-center text-sm text-[#123c50]"><FontAwesomeIcon icon={faClock} aria-hidden="true" className="mr-2 text-[#059b65]" />{t.durationLabel} <strong className="text-[#007989]">{duration}</strong></p>}</div>
      <div>{step(4, t.locationLabel)}<label className="block"><span className="sr-only">{t.locationLabel}</span><select className={inputClass} value={location} onChange={event => setLocation(event.target.value)}><option value="">{locationFailed ? t.locationUnavailable : t.locationPlaceholder}</option>{locations?.map(item => <option key={item} value={item}>{item}</option>)}</select></label></div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-2xl border border-[#cfe3eb] bg-[#f5fafb] p-2.5" aria-live="polite"><div><div className="flex items-center gap-2 font-bold text-[#123c50]"><FontAwesomeIcon icon={faTag} aria-hidden="true" className="text-[#0096a3]" />{t.estimateLabel}</div>{selectedModel && <p className="mt-1 text-sm text-[#48647a]">{selectedModel.displayName}</p>}{current?.quote && <p className="mt-2 text-sm text-[#48647a]">{t.dailyRate}: <strong>{money(current.quote.dailyRate)} / {t.durationDay}</strong></p>}</div><div className="text-right"><strong className="type-price block text-lg text-[#d9380c]">{!valid ? "\u2014" : !current ? t.estimateLoading : current.quote ? money(current.quote.totalAmount) : t.estimateUnavailable}</strong></div></div>
      <p className="text-xs leading-5 text-[#48647a]" role="status">{!model || !start || !end ? t.estimateHint : !valid ? pricingMessages.vi.invalidDates : current?.quote ? t.estimateFees : current ? t.estimateUnavailable : t.estimateLoading}</p>
      <Link href="/#doi-xe" className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#007989] px-4 text-center text-sm font-bold text-white shadow-md hover:bg-[#005f6d]">{t.quickButton} <FontAwesomeIcon icon={faArrowRight} aria-hidden="true" /></Link>
    </aside>
  </div></section>;
}
