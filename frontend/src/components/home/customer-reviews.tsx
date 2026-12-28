"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft, faArrowRight, faCommentDots, faQuoteRight, faStar } from "@fortawesome/free-solid-svg-icons";
import type { PublicCustomerReview } from "@/lib/catalog/api";
import messages from "@/messages/album.json";

export function CustomerReviews({ reviews, unavailable }: { reviews: PublicCustomerReview[]; unavailable: boolean }) {
  const t = messages.vi;
  const track = useRef<HTMLDivElement>(null);
  const [interacting, setInteracting] = useState(false);
  const [overflowing, setOverflowing] = useState(false);

  useEffect(() => {
    const element = track.current;
    if (!element) return;
    const update = () => setOverflowing(element.scrollWidth > element.clientWidth + 1);
    const observer = new ResizeObserver(update);
    observer.observe(element);
    update();
    return () => observer.disconnect();
  }, [reviews.length]);

  function moveReview(direction: -1 | 1) {
    const element = track.current;
    const card = element?.querySelector<HTMLElement>("article");
    if (!element || !card) return;
    const end = element.scrollWidth - element.clientWidth;
    const atBoundary = direction === 1 ? element.scrollLeft >= end - 2 : element.scrollLeft <= 2;
    const gap = Number.parseFloat(window.getComputedStyle(element).columnGap) || 0;
    element.scrollTo({
      left: atBoundary ? (direction === 1 ? 0 : end) : element.scrollLeft + direction * (card.offsetWidth + gap),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }

  useEffect(() => {
    if (interacting || reviews.length < 2) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const timer = window.setInterval(() => {
      const element = track.current;
      if (!element || motion.matches || document.hidden || element.scrollWidth <= element.clientWidth + 1) return;
      const bounds = element.getBoundingClientRect();
      if (bounds.bottom <= 0 || bounds.top >= window.innerHeight) return;
      const card = element.querySelector<HTMLElement>("article");
      if (!card) return;
      const gap = Number.parseFloat(window.getComputedStyle(element).columnGap) || 0;
      const atEnd = element.scrollLeft >= element.scrollWidth - element.clientWidth - 2;
      element.scrollTo({ left: atEnd ? 0 : element.scrollLeft + card.offsetWidth + gap, behavior: "smooth" });
    }, 5000);
    return () => window.clearInterval(timer);
  }, [interacting, reviews.length]);

  return (
    <section id="danh-gia" className="relative overflow-hidden border-t border-[#d7e8e9] bg-[#f3f9f9] py-10 sm:py-14 lg:py-16">
      <div aria-hidden="true" className="pointer-events-none absolute -right-32 -top-64 h-96 w-96 rounded-full border border-[#acd3d4] bg-[#e7f4f3] sm:h-[32rem] sm:w-[32rem]" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-64 -left-48 h-80 w-80 rounded-full border border-[#acd3d4] bg-[#eaf6f5]" />
      <div className="relative mx-auto flex max-w-7xl flex-col gap-7 px-4 sm:gap-10 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-[#b7d9dc] bg-[#eaf6f7] px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[#146676]"><FontAwesomeIcon icon={faCommentDots} aria-hidden="true" />{t.reviewEyebrow}</p>
            <h2 className="mt-4 text-3xl font-bold leading-tight text-[#101f30] sm:text-4xl">{t.reviewTitle}</h2>
            <p className="mt-2 text-sm text-[#526273] sm:text-base">{t.reviewDescription}</p>
          </div>
          {reviews.length > 1 && <div className="flex gap-3">
            <button type="button" onClick={() => moveReview(-1)} disabled={!overflowing} aria-label={t.previousReview} aria-controls="customer-review-track" className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#b7d4d6] text-[#176b78] transition-colors hover:bg-[#e2f2f2] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005267]"><FontAwesomeIcon icon={faArrowLeft} aria-hidden="true" /></button>
            <button type="button" onClick={() => moveReview(1)} disabled={!overflowing} aria-label={t.nextReview} aria-controls="customer-review-track" className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#176b78] text-white transition-colors hover:bg-[#0f5360] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005267]"><FontAwesomeIcon icon={faArrowRight} aria-hidden="true" /></button>
          </div>}
        </div>
        {reviews.length ? <div id="customer-review-track" ref={track} role="region" aria-label={t.reviewTitle} tabIndex={0} onMouseEnter={() => setInteracting(true)} onMouseLeave={() => setInteracting(false)} onFocus={() => setInteracting(true)} onBlur={() => setInteracting(false)} onTouchStart={() => setInteracting(true)} onTouchEnd={() => setInteracting(false)} onTouchCancel={() => setInteracting(false)} className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005267] sm:gap-6">
          {reviews.map(review => <article key={review.id} className={`flex min-h-64 min-w-0 shrink-0 snap-start flex-col rounded-2xl border border-[#c9dddf] bg-white p-5 shadow-[0_8px_18px_rgba(18,60,80,0.1)] sm:p-6 lg:basis-[calc((100%-3rem)/3)] ${reviews.length > 2 ? "basis-[84%] sm:basis-[44%] [@media_(pointer:coarse)_and_(min-width:1024px)_and_(max-width:1279px)]:basis-[44%]" : reviews.length > 1 ? "basis-[84%] sm:basis-[calc((100%-1.5rem)/2)]" : "basis-full sm:basis-[calc((100%-1.5rem)/2)]"}`}>
            <div className="flex items-start justify-between gap-3"><div aria-label={`${review.rating} ${t.reviewStars}`} className="flex items-center gap-1 text-[#db9b24]">{Array.from({ length: review.rating }, (_, index) => <FontAwesomeIcon key={index} icon={faStar} aria-hidden="true" />)}<span aria-hidden="true" className="ml-2 text-sm font-semibold text-[#334252]">{review.rating.toFixed(1)}</span></div><FontAwesomeIcon icon={faQuoteRight} aria-hidden="true" className="text-3xl text-[#d4e8e9]" /></div>
            <p className="mt-4 flex-1 whitespace-pre-wrap break-words text-sm leading-6 text-[#344454] sm:text-base">{review.content}</p>
            <div className="mt-6 flex items-center gap-3">{review.hasAvatar && <Image src={`/media/customer-review/${review.id}`} alt="" width={48} height={48} unoptimized className="h-12 w-12 shrink-0 rounded-full object-cover" />}<p className="min-w-0 break-words font-semibold text-[#145264]">{review.customerName}</p></div>
          </article>)}
        </div> : <div className="rounded-2xl border border-[#c9dddf] bg-white p-8 text-center text-sm text-[#3f484c]">{unavailable ? t.reviewUnavailable : t.reviewEmpty}</div>}
      </div>
    </section>
  );
}
