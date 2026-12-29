"use client";
import { useSiteChangeRevision } from "@/lib/site-change";

import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCalendar, faChevronLeft, faChevronRight, faFileLines, faGaugeHigh, faGears, faImage, faRoad, faPhone, faUsers, faXmark } from "@fortawesome/free-solid-svg-icons";
import { InquiryLink } from "./inquiry-link";
import { catalogMediaUrl } from "@/lib/catalog/media";
import { formatVnd } from "@/lib/catalog/money";
import type { CatalogModelCard, CatalogModelDetail } from "@/lib/catalog/types";
import home from "@/messages/home-hero.json";
import pricing from "@/messages/pricing.json";
import messages from "@/messages/catalog-detail.json";

// Render only text and a small set of formatting tags; never inject API HTML.
function renderDescription(source: string): ReactNode {
  const content = source.startsWith("SRHTML1:") ? source.slice("SRHTML1:".length) : source;
  const doc = new DOMParser().parseFromString(content, "text/html");
  function render(node: Node, key: number): ReactNode {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent;
    if (!(node instanceof HTMLElement)) return null;
    const children = Array.from(node.childNodes, render);
    switch (node.tagName) {
      case "BR": return <br key={key} />;
      case "P": return <p key={key}>{children}</p>;
      case "UL": return <ul key={key}>{children}</ul>;
      case "OL": return <ol key={key}>{children}</ol>;
      case "LI": return <li key={key}>{children}</li>;
      case "STRONG": case "B": return <strong key={key}>{children}</strong>;
      case "EM": case "I": return <em key={key}>{children}</em>;
      case "H2": case "H3": case "H4": return <p key={key} className="font-bold">{children}</p>;
      case "SCRIPT": case "STYLE": return null;
      default: return <Fragment key={key}>{children}</Fragment>;
    }
  }
  return Array.from(doc.body.childNodes, render);
}

export function CatalogDetailDialog({ model, bookingEnabled, onClose }: { model: CatalogModelCard; bookingEnabled: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const siteRevision = useSiteChangeRevision();
  const thumbnails = useRef<HTMLDivElement>(null);
  const [detail, setDetail] = useState<CatalogModelDetail | null>(null);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState(0);
  const [failedLogoUrl, setFailedLogoUrl] = useState<string | null>(null);
  const t = messages.vi;
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    const controller = new AbortController();
    fetch(`/api/catalog-detail/${encodeURIComponent(model.code)}`, { signal: controller.signal })
      .then(response => { if (!response.ok) throw new Error(); return response.json() as Promise<CatalogModelDetail>; })
      .then(value => { setDetail(value); setFailed(false); }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [model.code, siteRevision]);

  const images = detail?.images?.length ? detail.images : [model.primaryImage];
  useEffect(() => {
    const strip = thumbnails.current;
    const item = strip?.children.item(selected);
    if (!(strip && item instanceof HTMLElement)) return;
    const stripBounds = strip.getBoundingClientRect();
    const itemBounds = item.getBoundingClientRect();
    if (itemBounds.left < stripBounds.left) strip.scrollBy({ left: itemBounds.left - stripBounds.left, behavior: "smooth" });
    else if (itemBounds.right > stripBounds.right) strip.scrollBy({ left: itemBounds.right - stripBounds.right, behavior: "smooth" });
  }, [selected, images.length]);
  const image = images[selected] ?? images[0];
  const url = image && catalogMediaUrl(image.imageId, image.fileName);
  const logoUrl = detail?.brand.logoUrl;
  const safeLogoUrl = logoUrl && /^\/media\/system-logo\/\d{4}\/\d{2}\/\d{2}\/[a-f0-9]{32}\.(webp|jpg)$/.test(logoUrl) ? logoUrl : null;
  const transmission = model.transmissionCode && home.vi.transmissions[model.transmissionCode as keyof typeof home.vi.transmissions];
  const move = (step: number) => setSelected(index => (index + step + images.length) % images.length);
  const close = () => dialog.current?.close();
  const actionClass = "flex min-h-12 min-w-0 items-center justify-center gap-2 rounded-xl px-2 text-center text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087ea4] sm:min-h-14 sm:text-base";

  return <dialog ref={dialog} onClose={onClose} onClick={event => { if (event.target === event.currentTarget) close(); }} aria-labelledby={`detail-${model.code}`} className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[92dvh] w-full max-w-none overflow-hidden rounded-t-3xl bg-white p-0 text-[#0c1b30] shadow-2xl backdrop:bg-[#102532]/65 sm:inset-0 sm:m-auto sm:max-h-[90dvh] sm:w-[min(92vw,720px)] sm:rounded-3xl lg:w-[min(94vw,1320px)]">
    <div className="flex max-h-[92dvh] flex-col sm:max-h-[90dvh]">
      <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-slate-300 sm:hidden" />
      <div className="relative overflow-y-auto p-4 sm:p-6 lg:grid lg:grid-cols-2 lg:grid-rows-[min-content_1fr] lg:gap-x-7">
        <button type="button" onClick={close} aria-label={t.close} className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#718096] bg-white text-[#536477] hover:border-[#c62828] hover:bg-[#c62828] hover:text-white focus:border-[#c62828] focus:bg-[#c62828] focus:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c62828] sm:right-6 sm:top-6"><FontAwesomeIcon icon={faXmark} aria-hidden="true" /></button>
        <div className="mb-4 pr-11 lg:col-start-2 lg:row-start-1 lg:mb-5"><h2 id={`detail-${model.code}`} className="break-words text-2xl font-extrabold leading-tight tracking-tight text-[#0c1b30] sm:text-3xl lg:text-4xl">{model.displayName}</h2><p className="mt-1 text-sm text-slate-500">{model.category.name} · {model.brand.name}{transmission && ` · ${transmission}`}</p></div>
        <div className="lg:col-start-1 lg:row-span-2 lg:row-start-1">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-[#f1f5f7]">
            {url ? <Image src={url} alt={image.altText || model.displayName} fill unoptimized sizes="(min-width: 1024px) 48vw, 92vw" className="object-contain" /> : <span className="flex h-full items-center justify-center px-4 text-center text-sm text-slate-500">{pricing.vi.unavailable}</span>}
            {safeLogoUrl && failedLogoUrl !== safeLogoUrl && <span className="absolute left-3 top-3 flex h-12 w-16 items-center justify-center overflow-hidden rounded-xl bg-white p-1.5 shadow-sm sm:h-16 sm:w-20"><Image src={safeLogoUrl} alt={model.brand.name} width={80} height={64} unoptimized className="h-full w-full object-contain" onError={() => setFailedLogoUrl(safeLogoUrl)} /></span>}
            {images.length > 1 && <><button type="button" onClick={() => move(-1)} aria-label={t.previous} className="absolute left-3 top-1/2 hidden sm:flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white text-[#123c50] shadow hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-[#087ea4]"><FontAwesomeIcon icon={faChevronLeft} aria-hidden="true" /></button><button type="button" onClick={() => move(1)} aria-label={t.next} className="absolute right-3 top-1/2 hidden sm:flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white text-[#123c50] shadow hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-[#087ea4]"><FontAwesomeIcon icon={faChevronRight} aria-hidden="true" /></button></>}
            <span className="absolute bottom-3 right-3 rounded-full bg-black/70 px-3 py-1 text-sm font-semibold text-white" aria-live="polite"><FontAwesomeIcon icon={faImage} aria-hidden="true" className="mr-2" />{selected + 1} / {images.length}</span>
          </div>
          {images.length > 1 && <><div ref={thumbnails} className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">{images.map((photo, index) => { const src = catalogMediaUrl(photo.imageId, photo.fileName); return <button type="button" key={photo.imageId} onClick={() => setSelected(index)} aria-label={`${t.photo} ${index + 1}: ${model.displayName}`} aria-pressed={selected === index} className={`relative aspect-[4/3] w-[calc((100%-2rem)/5)] min-w-16 shrink-0 overflow-hidden rounded-xl border-[3px] bg-[#f1f5f7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087ea4] ${selected === index ? "border-[#006675]" : "border-transparent"}`}>{src && <Image src={src} alt="" fill unoptimized sizes="120px" className="object-cover" />}</button>; })}</div><div className="mt-2 flex flex-wrap justify-center">{images.map((photo, index) => <button type="button" key={photo.imageId} onClick={() => setSelected(index)} aria-label={`${t.photo} ${index + 1}: ${model.displayName}`} aria-pressed={selected === index} className="flex h-6 w-6 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-[#087ea4]"><span className={`h-2 w-2 rounded-full ${selected === index ? "bg-[#006675]" : "bg-slate-300"}`} /></button>)}</div></>}
        </div>
        <div className="mt-4 min-w-0 lg:col-start-2 lg:row-start-2 lg:mt-0">
          <div className="flex items-center gap-1 rounded-2xl bg-[#fff0e6] px-4 py-3"><FontAwesomeIcon icon={faCalendar} aria-hidden="true" className="block shrink-0 self-center text-xl text-[#f45110]" /><p className="min-w-0 text-sm sm:text-base"><strong>{t.rentalPrice}:</strong> <strong className="text-lg text-[#f45110] sm:text-2xl">{model.dailyRate ? formatVnd(model.dailyRate) : pricing.vi.contact}</strong>{model.dailyRate && <span className="ml-1">{pricing.vi.perDay}</span>}</p></div>
          {model.summary && <div className="mt-3 flex items-start gap-1 rounded-2xl bg-[#e0f2f3] px-4 py-3 text-sm sm:text-base"><FontAwesomeIcon icon={faRoad} aria-hidden="true" className="mt-0.5 text-xl text-[#008b91]" /><p className="break-words"><strong>{home.vi.suitable}:</strong> {model.summary}</p></div>}
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">{model.seatCount != null && <span><FontAwesomeIcon icon={faUsers} aria-hidden="true" /> {model.seatCount} {home.vi.seats}</span>}{transmission && <span><FontAwesomeIcon icon={faGears} aria-hidden="true" /> {transmission}</span>}{model.engineDisplacementCc != null && <span><FontAwesomeIcon icon={faGaugeHigh} aria-hidden="true" /> {model.engineDisplacementCc} cc</span>}</div>
          <div className="mt-5"><h3 className="flex items-center gap-3 text-lg font-bold sm:text-xl"><FontAwesomeIcon icon={faFileLines} aria-hidden="true" className="text-[#006d74]" />{t.description}</h3>
            {detail?.description && <div className="rich-description mt-2 whitespace-pre-line break-words text-sm leading-6 text-[#172538] sm:text-base">{renderDescription(detail.description)}</div>}
            {failed && <p className="mt-3 text-sm text-slate-500">{pricing.vi.unavailable}</p>}
            {!detail && !failed && <p className="mt-3 text-sm text-slate-500">{t.loading}</p>}
          </div>
        </div>
      </div>
      <div className="grid shrink-0 grid-cols-2 gap-2 border-t border-slate-100 bg-white p-4 sm:gap-4 sm:px-6 sm:pb-6" onClick={event => { if ((event.target as Element).closest("a")) close(); }}>
        <InquiryLink categoryCode={model.category.code} modelName={model.displayName} className={`${actionClass} border-2 border-[#006675] text-[#006675] hover:bg-[#eefbfb]`}><FontAwesomeIcon icon={faPhone} aria-hidden="true" />{t.contact}</InquiryLink>
        {bookingEnabled ? <Link href={`/dat-xe/${encodeURIComponent(model.code)}`} className={`${actionClass} bg-[#00616a] text-white hover:bg-[#004d55]`}><FontAwesomeIcon icon={faCalendar} aria-hidden="true" />{home.vi.bookNow}</Link> : <button type="button" disabled title={home.vi.bookingUnavailable} className={`${actionClass} cursor-not-allowed bg-[#00616a] text-white opacity-60`}><FontAwesomeIcon icon={faCalendar} aria-hidden="true" />{home.vi.bookNow}</button>}
      </div>
    </div>
  </dialog>;
}
