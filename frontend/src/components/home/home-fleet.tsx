"use client";
import { useState } from "react";
import Link from "next/link";
import { CatalogCard } from "@/components/catalog/catalog-card";
import type { CatalogModelCard, VehicleFamily } from "@/lib/catalog/types";
import messages from "@/messages/home-hero.json";
export function HomeFleet({ models, unavailable }: { models: CatalogModelCard[]; unavailable: boolean }) {
 const [family, setFamily] = useState<VehicleFamily | "all">("all");
 const filtered = family === "all" ? models : models.filter(model => model.family === family);
 const t = messages.vi;
 return <section id="doi-xe" className="bg-[#f7fafc] py-8 sm:py-12 lg:py-16"><div className="mx-auto max-w-7xl px-4 sm:px-6"><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-semibold text-[#005267]">{t.fleetEyebrow}</p><h2 className="mt-1 text-[32px] font-bold leading-10 text-[#181c1e]">{t.fleetTitle}</h2><p className="mt-1 text-sm text-[#3f484c]">{t.fleetDescription}</p></div><div className="grid w-full grid-cols-3 gap-1 rounded-full sm:flex sm:w-auto sm:flex-wrap border border-[#bfc8cd] bg-white p-1">{([["all",t.filterAll],["Motorcycle",t.motorcycle],["Car",t.car]] as const).map(([value,label]) => <button type="button" key={value} aria-pressed={family === value} onClick={() => setFamily(value)} className={`min-w-0 rounded-full px-2 py-2 text-center text-xs font-semibold sm:px-4 ${family === value ? "bg-[#005267] text-white" : "text-[#3f484c]"}`}>{label}</button>)}</div></div>{filtered.length ? <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">{filtered.map(model => <div key={model.code} className="min-w-0 [&>article]:h-full"><CatalogCard model={model} compact /></div>)}</div> : <div className="mt-8 rounded-2xl border border-dashed border-[#bfc8cd] bg-white p-8 text-center text-sm text-[#3f484c]">{unavailable ? t.fleetUnavailable : t.fleetEmpty}</div>}<div className="mt-8 text-center"><Link href="/xe" className="inline-flex rounded-full border border-[#bfc8cd] bg-white px-6 py-3 text-sm font-semibold text-[#005267]">{t.all} &rarr;</Link></div></div></section>;
}
