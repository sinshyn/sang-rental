"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowRight, faCar, faMotorcycle, faLocationDot, faCircleCheck } from "@fortawesome/free-solid-svg-icons";
import messages from "@/messages/home-hero.json";
import type { CatalogModelCard } from "@/lib/catalog/types";

type Quote = { totalAmount: string; vouchers: { code: string; groupName: string; percent: number; eligible: boolean }[] };
export function HomeHero({ models }: { models: CatalogModelCard[] }) {
  const t = messages.vi;
  const [family, setFamily] = useState<"Motorcycle" | "Car">("Motorcycle");
  const [model, setModel] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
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
      if (typeof data.totalAmount !== "string" || !Array.isArray(data.vouchers)) throw new Error();
      setResult({ key, quote: data });
    }).catch(() => { if (!controller.signal.aborted) setResult({ key, quote: null }); });
    return () => controller.abort();
  }, [model, start, end, key, valid]);
  const current = valid && result?.key === key ? result : null;
  const inputClass = "min-w-0 max-w-full w-full rounded-xl border border-[#bfc8cd] bg-white px-3 py-2.5 text-sm text-[#181c1e]";
  return <section className="home-reference-hero relative overflow-hidden border-b border-[#bfc8cd] bg-[#f1f4f6]"><div className="absolute inset-0 bg-gradient-to-r from-[#f7fafc]/80 via-[#f7fafc]/60 to-[#f7fafc]/10" /><div className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 items-center gap-6 px-4 py-8 sm:px-6 sm:py-12 lg:grid-cols-12 lg:gap-8 lg:py-16">
    <div className="flex flex-col items-start gap-4 lg:col-span-7 lg:gap-6"><span className="inline-flex items-center gap-1 rounded-full border border-[#bfc8cd] bg-white px-3 py-1 text-xs font-semibold text-[#005267]"><FontAwesomeIcon icon={faLocationDot} aria-hidden="true" /> {t.tag}</span><h1 className="text-[32px] font-extrabold leading-[38px] tracking-tight text-[#181c1e] md:text-[52px] md:leading-[60px]">{t.title}</h1><p className="max-w-prose text-base leading-6 text-[#3f484c]">{t.description}</p><span className="inline-flex items-center gap-2 rounded-full bg-[#005267] px-4 py-2 text-sm font-semibold text-white"><FontAwesomeIcon icon={faCircleCheck} aria-hidden="true" />{t.quickHint}</span><div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:gap-4"><a href="#doi-xe" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#005267] px-3 py-3 text-center text-sm sm:px-6 font-semibold text-white"><FontAwesomeIcon icon={faMotorcycle} aria-hidden="true" />{t.discover}</a><a href="#uu-dai" className="inline-flex min-h-12 items-center justify-center rounded-full border border-[#bfc8cd] bg-white px-3 py-3 text-center text-sm sm:px-6 font-semibold text-[#005267]">{t.offersLink}</a></div></div>
    <aside className="flex flex-col min-w-0 gap-4 rounded-3xl border border-[#bfc8cd] bg-white p-4 shadow-lg sm:p-6 lg:col-span-5"><div><span className="text-xs font-semibold text-[#005267]">{t.quickLabel}</span><h2 className="mt-1 text-xl font-bold text-[#181c1e] sm:text-2xl">{t.quickTitle}</h2></div><p className="text-sm text-[#3f484c]">{t.quickIntro}</p><div aria-label={t.familyLabel} className="grid grid-cols-2 gap-2 rounded-2xl border border-[#bfc8cd] bg-[#f1f4f6] p-1">{([ ["Motorcycle", t.motorcycle, faMotorcycle], ["Car", t.car, faCar] ] as const).map(([value, label, icon]) => <button key={value} type="button" aria-pressed={family === value} onClick={() => { setFamily(value); setModel(""); }} className={`flex items-center justify-center gap-2 min-w-0 rounded-xl px-2 py-3 text-center text-sm font-semibold sm:px-4 ${family === value ? "bg-[#005267] text-white" : "text-[#3f484c]"}`}><FontAwesomeIcon icon={icon} aria-hidden="true" />{label}</button>)}</div>
    <label className="space-y-1 text-sm font-semibold">{t.modelLabel}<select className={inputClass} value={model} onChange={event => setModel(event.target.value)}><option value="">{t.modelPlaceholder}</option>{models.filter(item => item.family === family).map(item => <option key={item.code} value={item.code}>{item.displayName}</option>)}</select></label>
    <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2"><label className="space-y-1 text-sm font-semibold">{t.pickupLabel}<input type="datetime-local" className={inputClass} value={start} onChange={event => setStart(event.target.value)} /></label><label className="space-y-1 text-sm font-semibold">{t.returnLabel}<input type="datetime-local" className={inputClass} value={end} onChange={event => setEnd(event.target.value)} /></label></div>
    <label className="space-y-1 text-sm font-semibold">{t.locationLabel}<select className={inputClass} value={location} onChange={event => setLocation(event.target.value)}><option value="">{locationFailed ? t.locationUnavailable : t.locationPlaceholder}</option>{locations?.map(item => <option key={item} value={item}>{item}</option>)}</select></label>
    <div className="rounded-xl border border-[#bfc8cd] bg-[#f1f4f6] p-4 text-sm text-[#3f484c]" aria-live="polite"><span className="block text-xs">{t.estimateLabel}</span><strong className="mt-1 block text-lg text-[#005267]">{!valid ? t.estimateHint : !current ? t.estimateLoading : current.quote ? `${Number(current.quote.totalAmount).toLocaleString("vi-VN")} ₫` : t.estimateUnavailable}</strong><span className="mt-1 block text-xs">{t.estimateFees}</span>{current?.quote?.vouchers.filter(voucher => voucher.eligible).map(voucher => <span key={voucher.code} className="mt-2 mr-2 inline-block rounded-full bg-[#a63b00] px-3 py-1 text-xs font-semibold text-white">{voucher.groupName}: {voucher.percent}%</span>)}</div><Link href={model ? `/xe/${encodeURIComponent(model)}` : `/xe?family=${family}`} className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#005267] px-4 text-sm font-semibold text-white">{t.quickButton} <FontAwesomeIcon icon={faArrowRight} aria-hidden="true" /></Link></aside>
  </div></section>;
}
