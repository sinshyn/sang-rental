"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCar, faHeart, faMotorcycle, faFire } from "@fortawesome/free-solid-svg-icons";
import { CatalogCard } from "@/components/catalog/catalog-card";
import type { CatalogCategory, CatalogModelCard, CatalogPage } from "@/lib/catalog/types";
import messages from "@/messages/home-hero.json";

const storageKey = "sangrental.favorite-models.v1";
const eventName = "sangrental:favorites-changed";
function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(eventName, callback);
  return () => { window.removeEventListener("storage", callback); window.removeEventListener(eventName, callback); };
}
function snapshot() { try { return localStorage.getItem(storageKey) ?? "[]"; } catch { return "[]"; } }
function readFavorites(value: string): string[] {
  try { const result: unknown = JSON.parse(value); return Array.isArray(result) ? result.filter((item): item is string => typeof item === "string") : []; } catch { return []; }
}
function subscribeWidth(callback: () => void) { window.addEventListener("resize", callback); return () => window.removeEventListener("resize", callback); }
function columns() { return window.innerWidth >= 1024 ? 4 : window.innerWidth >= 768 ? 3 : 2; }
export function HomeFleet({ models: initialModels, hasNext: initialHasNext, categories, unavailable, bookingEnabled }: { models: CatalogModelCard[]; hasNext: boolean; categories: CatalogCategory[]; unavailable: boolean; bookingEnabled: boolean }) {
  const [filter, setFilter] = useState("all");
  const [models, setModels] = useState(initialModels);
  const [hasNext, setHasNext] = useState(initialHasNext);
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState(3);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [revision, setRevision] = useState(0);
  const handledRevision = useRef(0);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    const changed = () => setRevision(value => value + 1);
    window.addEventListener("sangrental:site-changed", changed);
    return () => { mounted.current = false; window.removeEventListener("sangrental:site-changed", changed); };
  }, []);
  useEffect(() => {
    if (loading || revision === handledRevision.current) return;
    handledRevision.current = revision;
    async function refresh() {
      setLoading(true);
      try {
        let currentPage = 1;
        let more = true;
        let updated: CatalogModelCard[] = [];
        while (more && (currentPage <= page || filter !== "all")) {
          const response = await fetch(`/api/home-featured?page=${currentPage}`, { cache: "no-store" });
          if (!response.ok) throw new Error("Featured models unavailable");
          const result: CatalogPage = await response.json();
          if (result.items.length === 0 && result.hasNext) throw new Error("Invalid featured models page");
          updated = [...updated, ...result.items];
          more = result.hasNext;
          currentPage++;
        }
        if (mounted.current) { setModels(updated); setPage(currentPage - 1); setHasNext(more); setLoadError(false); }
      } catch { if (mounted.current) setLoadError(true); }
      finally { if (mounted.current) setLoading(false); }
    }
    void refresh();
  }, [revision, loading, page, filter]);
  const columnCount = useSyncExternalStore(subscribeWidth, columns, () => 4);
  const [storageError, setStorageError] = useState(false);
  const rawFavorites = useSyncExternalStore(subscribe, snapshot, () => "[]");
  const favorites = readFavorites(rawFavorites);
  const t = messages.vi;
  const filtered = filter === "all" ? models : filter === "favorites" ? models.filter(model => favorites.includes(model.code)) : models.filter(model => `category:${model.category.code}` === filter);
  async function loadPages(all: boolean) {
    let nextPage = page;
    let more = hasNext;
    let accumulated = models;
    while (more) {
      const response = await fetch(`/api/home-featured?page=${nextPage + 1}`, { cache: "no-store" });
      if (!response.ok) throw new Error("Featured models unavailable");
      const result: CatalogPage = await response.json();
      if (result.items.length === 0 && result.hasNext) throw new Error("Invalid featured models page");
      accumulated = [...accumulated, ...result.items];
      nextPage += 1;
      more = result.hasNext;
      setModels(accumulated); setPage(nextPage); setHasNext(more);
      if (!all) break;
    }
  }
  async function changeFilter(value: string) {
    setLoading(true); setLoadError(false);
    try { if (value !== "all" && hasNext) await loadPages(true); setFilter(value); setRows(3); }
    catch { setLoadError(true); }
    finally { setLoading(false); }
  }
  async function showMore() {
    setLoading(true); setLoadError(false);
    try { if (filtered.length <= rows * columnCount && hasNext) await loadPages(false); setRows(value => value + 3); }
    catch { setLoadError(true); }
    finally { setLoading(false); }
  }
  function toggleFavorite(code: string) {
    try {
      const next = favorites.includes(code) ? favorites.filter(item => item !== code) : [...favorites, code];
      localStorage.setItem(storageKey, JSON.stringify(next));
      setStorageError(false);
      window.dispatchEvent(new Event(eventName));
    } catch { setStorageError(true); }
  }
  return <section id="doi-xe" className="bg-[var(--customer-page-background)] py-8 sm:py-12"><div className="mx-auto max-w-7xl px-4 sm:px-6">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wide text-[#087e8b]">{t.fleetEyebrow}</p><h2 className="mt-1 text-2xl font-black italic text-black sm:text-3xl">{t.fleetTitle}</h2></div></div>
    <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label={t.familyLabel}>{[{ value: "all", label: t.filterAll, icon: faFire }, ...categories.map(category => ({ value: `category:${category.code}`, label: category.name, icon: category.family === "Car" ? faCar : faMotorcycle })), { value: "favorites", label: t.favorites, icon: faHeart }].map(item => <button key={item.value} type="button" disabled={loading} aria-pressed={filter === item.value} onClick={() => void changeFilter(item.value)} className={`min-h-10 rounded-full px-4 py-2 text-sm font-bold disabled:opacity-60 ${filter === item.value ? "bg-[#006675] text-white" : "bg-[#e8f0f3] text-[#123c50] hover:bg-[#d8ebee]"}`}><FontAwesomeIcon icon={item.icon} aria-hidden="true" className="mr-2" />{item.label}</button>)}</div>
    {storageError && <p role="status" className="mt-2 text-sm text-[#a62f0c]">{t.favoriteStorageError}</p>}
    {filtered.length ? <div className="mt-4 flex flex-wrap justify-center gap-2 px-1 pb-4 pt-1 sm:gap-4">{filtered.slice(0, rows * columnCount).map(model => <div key={model.code} className="min-w-0 basis-[calc((100%-0.5rem)/2)] sm:basis-[calc((100%-1rem)/2)] md:basis-[calc((100%-2rem)/3)] lg:basis-[calc((100%-3rem)/4)]"><CatalogCard model={model} bookingEnabled={bookingEnabled} compact favorite={favorites.includes(model.code)} onToggleFavorite={toggleFavorite} /></div>)}</div> : <div className="mt-6 rounded-2xl border border-dashed border-[#bfc8cd] bg-white p-8 text-center text-sm text-[#3f484c]">{unavailable ? t.fleetUnavailable : filter === "favorites" ? t.favoriteEmpty : t.fleetEmpty}</div>}
    {loadError && <p role="alert" className="mt-3 text-center text-sm text-[#a62f0c]">{t.fleetLoadError}</p>}
    {(filtered.length > rows * columnCount || (filter === "all" && hasNext)) && <div className="mt-4 text-center"><button type="button" disabled={loading} onClick={() => void showMore()} className="min-h-11 rounded-full bg-[#006675] px-6 py-2 text-sm font-bold text-white hover:bg-[#005362] disabled:opacity-60">{loading ? t.fleetLoading : t.fleetShowMore}</button></div>}
  </div></section>;
}
