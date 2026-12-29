"use client";

import { useState } from "react";
import { CatalogDetailDialog } from "./catalog-detail-dialog";
import Image from "next/image";
import Link from "next/link";
import { catalogMediaUrl } from "@/lib/catalog/media";
import { formatVnd } from "@/lib/catalog/money";
import { InquiryLink } from "@/components/catalog/inquiry-link";
import pricingMessages from "@/messages/pricing.json";
import homeMessages from "@/messages/home-hero.json";
import detailMessages from "@/messages/catalog-detail.json";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faHeart, faUsers, faGears, faGaugeHigh, faCrown } from "@fortawesome/free-solid-svg-icons";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import type { CatalogModelCard } from "@/lib/catalog/types";

const regularHeart: IconDefinition = { prefix: "far", iconName: "heart", icon: [512, 512, [], "f004", "M458.4 64.3C400.6 15.7 311.3 23 256 79.3 200.7 23 111.4 15.6 53.6 64.3-21.6 127.6-10.6 230.8 43 285.5l175.4 178.7c10 10.2 23.4 15.9 37.6 15.9 14.3 0 27.6-5.6 37.6-15.8L469 285.6c53.5-54.7 64.7-157.9-10.6-221.3zm-23.6 187.5L259.4 430.5c-2.4 2.4-4.4 2.4-6.8 0L77.2 251.8c-36.5-37.2-43.9-107.6 7.3-150.7 38.9-32.7 98.9-27.8 136.5 10.5l35 35.7 35-35.7c37.8-38.5 97.8-43.2 136.5-10.6 51.1 43.1 43.5 113.9 7.3 150.8z"] };
function CardPrice({ value }: { value: string }) {
  const formatted = formatVnd(value);
  if (!formatted.endsWith(" VND")) return formatted;
  return <>{formatted.slice(0, -4)}<sup className="ml-0.5 text-[0.85em] opacity-70">₫</sup></>;
}

export function CatalogCard({ model, bookingEnabled, compact = false, favorite = false, onToggleFavorite }: { model: CatalogModelCard; bookingEnabled: boolean; compact?: boolean; favorite?: boolean; onToggleFavorite?: (code: string) => void }) {
  const [detailOpen, setDetailOpen] = useState(false);
  const imageUrl = catalogMediaUrl(model.primaryImage.imageId, model.primaryImage.fileName);
  const modelName = model.displayName;
  if (compact) return <><article onClick={(event) => { if (!(event.target as Element).closest("a, button")) setDetailOpen(true); }} className="fleet-card group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border-4 border-white bg-white shadow-[0_4px_12px_rgba(18,60,80,0.14)] motion-safe:transition-[translate,box-shadow] motion-safe:duration-300 motion-safe:ease-out hover:shadow-[0_12px_28px_rgba(18,60,80,0.22)] motion-safe:hover:-translate-y-1">
    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#f1f5f7]">
      {imageUrl ? <Image src={imageUrl} alt={model.primaryImage.altText || model.displayName} width={model.primaryImage.width} height={model.primaryImage.height} unoptimized className="absolute inset-0 h-full w-full object-contain motion-safe:transition-[scale] motion-safe:duration-300 motion-safe:ease-out motion-safe:group-hover:scale-[1.03]" /> : <div className="absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">{pricingMessages.vi.unavailable}</div>}
      {model.isFeatured && <span className="featured-badge absolute left-2 top-2"><FontAwesomeIcon icon={faCrown} aria-hidden="true" className="featured-badge-icon" /><span>{homeMessages.vi.featuredBadge}</span></span>}
      {onToggleFavorite && <button type="button" aria-pressed={favorite} aria-label={`${favorite ? homeMessages.vi.removeFavorite : homeMessages.vi.addFavorite}: ${model.displayName}`} onClick={() => onToggleFavorite(model.code)} className={`absolute right-1 top-1 flex h-11 w-11 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-[#087ea4] ${favorite ? "text-[#e54348]" : "text-[#123c50]"}`}><FontAwesomeIcon icon={favorite ? faHeart : regularHeart} aria-hidden="true" className="!h-7 !w-7" /></button>}
    </div>
    <div className="flex flex-1 flex-col px-1 pb-2 pt-3 sm:px-3"><button type="button" onClick={() => setDetailOpen(true)} className="sr-only focus:not-sr-only">{detailMessages.vi.description}: {modelName}</button><h3 className="type-vehicle min-w-0 break-words text-base font-extrabold leading-tight text-[#123c50]">{modelName}</h3><p className="mt-2 text-xs text-[#667680]">{model.category.name} <span aria-hidden="true">|</span> {model.brand.name}</p><div className="mt-2 flex flex-wrap gap-x-2 gap-y-1 text-xs text-[#667680]">{model.engineDisplacementCc != null && <span><FontAwesomeIcon icon={faGaugeHigh} aria-hidden="true" /> {model.engineDisplacementCc} cc</span>}{model.seatCount != null && <span><FontAwesomeIcon icon={faUsers} aria-hidden="true" /> {model.seatCount} {homeMessages.vi.seats}</span>}{model.transmissionCode && homeMessages.vi.transmissions[model.transmissionCode as keyof typeof homeMessages.vi.transmissions] && <span><FontAwesomeIcon icon={faGears} aria-hidden="true" /> {homeMessages.vi.transmissions[model.transmissionCode as keyof typeof homeMessages.vi.transmissions]}</span>}</div>{model.summary && <p className="mt-2 line-clamp-2 break-words rounded-lg bg-[#FFF4E5] px-2 py-1 text-sm leading-5 text-[#1F2937]"><strong className="font-bold text-[#C2410C]">{homeMessages.vi.suitable}:</strong> {model.summary}</p>}<p className="card-price-line mt-auto pt-2 text-sm font-extrabold text-[#c62828]">{model.dailyRate ? <><span className="type-price"><CardPrice value={model.dailyRate} /></span>{pricingMessages.vi.perDay}</> : pricingMessages.vi.contact}</p>
      <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2"><InquiryLink categoryCode={model.category.code} modelName={model.displayName} className="flex min-h-10 min-w-0 items-center justify-center rounded-full border border-[#70c7cf] bg-white px-2 text-center text-xs font-bold text-[#006675] hover:bg-[#eefbfb] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087ea4] sm:text-sm" />{bookingEnabled ? <Link href={`/dat-xe/${encodeURIComponent(model.code)}`} className="flex min-h-10 min-w-0 items-center justify-center rounded-full bg-[#006675] px-2 text-center text-xs font-bold text-white hover:bg-[#00505c] sm:text-sm">{homeMessages.vi.bookNow}</Link> : <button type="button" disabled title={homeMessages.vi.bookingUnavailable} className="min-h-10 min-w-0 cursor-not-allowed rounded-full bg-[#006675] px-2 text-xs font-bold text-white opacity-60 sm:text-sm">{homeMessages.vi.bookNow}</button>}</div>
    </div>
  </article>{detailOpen && <CatalogDetailDialog model={model} bookingEnabled={bookingEnabled} onClose={() => setDetailOpen(false)} />}</>;
  return <article className="group flex min-w-0 flex-col overflow-hidden rounded-3xl border border-border bg-white shadow-sm motion-safe:transition-[translate,box-shadow] motion-safe:duration-300 motion-safe:ease-out hover:shadow-[0_12px_28px_rgba(18,60,80,0.16)] motion-safe:hover:-translate-y-1">
    <div className={`relative ${compact ? "h-48 sm:h-auto sm:aspect-[4/3]" : "aspect-[4/3]"} w-full shrink-0 overflow-hidden bg-muted`}>
      {imageUrl ? <Image src={imageUrl} alt={model.primaryImage.altText || model.displayName}
        width={model.primaryImage.width} height={model.primaryImage.height} unoptimized
        className="absolute inset-0 h-full w-full object-cover motion-safe:transition-[scale] motion-safe:duration-300 motion-safe:ease-out motion-safe:group-hover:scale-[1.03]" /> : <div className="absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">Ảnh đang chờ cấu hình</div>}
      {model.isFeatured ? <span className="featured-badge absolute left-4 top-4"><FontAwesomeIcon icon={faCrown} aria-hidden="true" className="featured-badge-icon" /><span>{homeMessages.vi.featuredBadge}</span></span> : null}
    </div>
    <div className={`flex flex-1 flex-col ${compact ? "p-4 sm:p-5" : "p-5"}`}>
      <p className="text-xs font-semibold uppercase tracking-[0.15em] text-secondary">{model.brand.name} · {model.category.name}</p>
      <h3 className="type-vehicle mt-2 break-words text-xl font-bold text-foreground">{modelName}</h3>
      {model.summary ? <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground">{model.summary}</p> : null}
      <p className="mt-auto pt-3 font-bold text-[#087ea4]">{model.dailyRate ? <><span className="type-price text-lg text-[#c62828]"><CardPrice value={model.dailyRate} /></span> <span className="text-sm font-normal text-muted-foreground">{pricingMessages.vi.perDay}</span></> : pricingMessages.vi.contact}</p>
      <div className={`gap-2 pt-3 ${compact ? "grid grid-cols-1 md:grid-cols-2" : "flex flex-col md:flex-row"}`}>
        <InquiryLink categoryCode={model.category.code} modelName={model.displayName} />
        {bookingEnabled ? <Link href={`/dat-xe/${encodeURIComponent(model.code)}`} className="flex min-h-11 min-w-0 flex-1 items-center justify-center rounded-xl bg-[#087ea4] px-3 py-2 text-center text-sm font-semibold text-white">Đặt ngay</Link> : <button type="button" disabled title="Chức năng đặt xe đang được hoàn thiện" className="min-h-11 min-w-0 flex-1 cursor-not-allowed rounded-xl bg-[#087ea4] px-3 py-2 text-sm font-semibold text-white">Đặt ngay</button>}
      </div>
    </div>
  </article>;
}

