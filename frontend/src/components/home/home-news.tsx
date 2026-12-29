"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowRight, faCalendar, faChevronLeft, faChevronRight } from "@fortawesome/free-solid-svg-icons";
import type { PublicArticle } from "@/lib/catalog/api";
import messages from "@/messages/articles.json";

const topicColors = ["bg-[#e5f4f7] text-[#07576c]", "bg-[#fff0e5] text-[#a43e06]", "bg-[#e9f1ff] text-[#174d9b]", "bg-[#f2eaff] text-[#663b91]", "bg-[#e8f6e9] text-[#28673d]", "bg-[#fff2d6] text-[#805507]", "bg-[#fce8ed] text-[#9d3654]", "bg-[#e3f5f2] text-[#126c62]"];
function publicationDate(value?: string | null) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Ho_Chi_Minh" }).format(date);
}
export function HomeNews({ articles }: { articles: PublicArticle[] }) {
  const t = messages.vi;
  const topics = Array.from(new Set(articles.map(article => article.topic?.trim() || t.badge))).sort();
  const track = useRef<HTMLDivElement>(null);
  const [overflowing, setOverflowing] = useState(false);
  const [interacting, setInteracting] = useState(false);
  useEffect(() => {
    const element = track.current;
    if (!element) return;
    const update = () => setOverflowing(element.scrollWidth > element.clientWidth + 1);
    const observer = new ResizeObserver(update);
    observer.observe(element);
    update();
    return () => observer.disconnect();
  }, [articles.length]);

  function move(direction: -1 | 1) {
    const element = track.current;
    const card = element?.querySelector<HTMLElement>("article");
    if (!element || !card) return;
    const end = element.scrollWidth - element.clientWidth;
    const boundary = direction === 1 ? element.scrollLeft >= end - 2 : element.scrollLeft <= 2;
    const gap = Number.parseFloat(window.getComputedStyle(element).columnGap) || 0;
    element.scrollTo({ left: boundary ? (direction === 1 ? 0 : end) : element.scrollLeft + direction * (card.offsetWidth + gap), behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }

  useEffect(() => {
    if (!overflowing || interacting) return;
    const timer = window.setInterval(() => {
      const element = track.current;
      if (!element || document.hidden || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const bounds = element.getBoundingClientRect();
      if (bounds.bottom <= 0 || bounds.top >= window.innerHeight) return;
      const card = element.querySelector<HTMLElement>("article");
      if (!card) return;
      const gap = Number.parseFloat(window.getComputedStyle(element).columnGap) || 0;
      const end = element.scrollWidth - element.clientWidth;
      element.scrollTo({ left: element.scrollLeft >= end - 2 ? 0 : element.scrollLeft + card.offsetWidth + gap, behavior: "smooth" });
    }, 5000);
    return () => window.clearInterval(timer);
  }, [overflowing, interacting]);

  if (!articles.length) return null;
  return <section className="bg-[var(--customer-page-background)] py-10 sm:py-14 lg:py-16" aria-labelledby="home-news-title">
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="text-left"><p className="inline-flex rounded-full border border-[#b3dce5] bg-[#e5f4f7] px-4 py-1 text-xs font-bold uppercase tracking-wider text-[#087ea4]">{t.eyebrow}</p><h2 id="home-news-title" className="mt-4 text-3xl font-bold leading-tight text-black sm:text-4xl">{t.heading}</h2><p className="mt-3 text-sm leading-6 text-[#667680] sm:text-base">{t.description}</p></div>
      <div className="relative mt-8" onMouseEnter={() => setInteracting(true)} onMouseLeave={() => setInteracting(false)} onFocus={() => setInteracting(true)} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setInteracting(false); }}>
        <div id="home-news-track" ref={track} role="region" aria-label={t.heading} tabIndex={0} className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087ea4]">
          {articles.map(article => <article key={article.slug} className={`min-w-0 shrink-0 snap-start lg:basis-[calc((100%-2rem)/3)] ${articles.length > 2 ? "basis-[84%] sm:basis-[44%] [@media_(pointer:coarse)_and_(min-width:1024px)_and_(max-width:1279px)]:basis-[44%]" : articles.length > 1 ? "basis-[84%] sm:basis-[calc((100%-1rem)/2)]" : "basis-full sm:basis-[calc((100%-1rem)/2)]"}`}><Link href={`/bai-viet/${encodeURIComponent(article.slug)}`} className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#d4e6ef] bg-white shadow-sm transition-shadow hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[#087ea4]">
            <div className="relative aspect-[16/9] bg-[#eaf3f6]">{article.coverMediaId && <Image src={`/media/content/${article.coverMediaId.replaceAll("-", "")}`} alt="" fill unoptimized sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw" className="object-cover" />}</div>
            <div className="flex flex-1 flex-col p-5"><div className="flex flex-wrap items-center justify-between gap-2"><span className={`w-fit rounded-full px-3 py-1 text-xs font-bold ${topicColors[topics.indexOf(article.topic?.trim() || t.badge) % topicColors.length]}`}>{article.topic?.trim() || t.badge}</span>{publicationDate(article.publishedAtUtc) && <time dateTime={article.publishedAtUtc ?? undefined} className="whitespace-nowrap text-xs text-[#667f8c]"><FontAwesomeIcon icon={faCalendar} aria-hidden="true" className="mr-1.5" />{publicationDate(article.publishedAtUtc)}</time>}</div><h3 className="mt-3 line-clamp-2 !text-xl !font-black !leading-snug text-[#123c50] transition-colors group-hover:text-[#0d4fc9]">{article.title}</h3>{article.summary && <p className="mt-3 line-clamp-2 text-sm leading-6 text-[#667680]">{article.summary}</p>}<span className="mt-auto pt-5 text-sm font-semibold text-[#087ea4]">{t.readMore} <FontAwesomeIcon icon={faArrowRight} aria-hidden="true" className="ml-1" /></span></div>
          </Link></article>)}
        </div>
        {overflowing && <><button type="button" onClick={() => move(-1)} aria-label={t.previous} aria-controls="home-news-track" className="absolute left-0 top-1/2 hidden h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-[#087ea4] shadow-md hover:bg-[#e5f4f7] focus-visible:outline-2 focus-visible:outline-[#087ea4] sm:flex"><FontAwesomeIcon icon={faChevronLeft} aria-hidden="true" /></button><button type="button" onClick={() => move(1)} aria-label={t.next} aria-controls="home-news-track" className="absolute right-0 top-1/2 hidden h-11 w-11 translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-[#087ea4] shadow-md hover:bg-[#e5f4f7] focus-visible:outline-2 focus-visible:outline-[#087ea4] sm:flex"><FontAwesomeIcon icon={faChevronRight} aria-hidden="true" /></button></>}
      </div>
    </div>
  </section>;
}
