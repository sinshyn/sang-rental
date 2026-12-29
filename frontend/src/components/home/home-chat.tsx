"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faClock, faCommentDots, faMagnifyingGlass, faMapLocationDot, faPaperPlane, faXmark } from "@fortawesome/free-solid-svg-icons";
import messages from "@/messages/chat.json";

type Message = { role: "user" | "model"; text: string };
export function HomeChat({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const t = messages.vi;
  const [text, setText] = useState("");
  const [items, setItems] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [error, setError] = useState("");
  const [failedMessage, setFailedMessage] = useState("");
  const history = useRef<Message[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const sending = useRef(false);
  useEffect(() => { if (open && items.length) endRef.current?.scrollIntoView({ block: "nearest" }); }, [items, loading, error, open]);
  async function send(value: string) {
    value = value.trim(); if (!value || sending.current) return;
    sending.current = true;
    setSuggestionsOpen(false);
    const next: Message[] = [...history.current, { role: "user" as const, text: value }].slice(-9);
    setItems(next); setText(""); setError(""); setFailedMessage(""); setLoading(true);
    try {
      const response = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: next }) });
      const data = await response.json();
      if (!response.ok || typeof data.answer !== "string") {
        setError(data.error === "busy" || response.status === 429 ? t.busy : data.error === "data_unavailable" ? t.dataUnavailable : t.error);
        setFailedMessage(value);
        return;
      }
      const completed: Message[] = [...next, { role: "model", text: data.answer }];
      history.current = completed;
      setItems(completed);
    } catch { setError(t.error); setFailedMessage(value); } finally { sending.current = false; setLoading(false); }
  }
  return <div className="mr-6">
    {open && <section aria-label={t.title} className="fixed right-[max(8px,env(safe-area-inset-right))] bottom-[max(12px,env(safe-area-inset-bottom))] z-40 flex h-[min(680px,calc(100dvh-24px))] w-[min(420px,calc(100vw-16px))] flex-col overflow-hidden rounded-[24px] border border-white/80 bg-[#fff5f7] shadow-[0_18px_55px_rgba(18,60,80,0.25)] sm:bottom-[max(24px,env(safe-area-inset-bottom))]">
      <header className="relative flex shrink-0 items-center gap-3 overflow-hidden bg-gradient-to-r from-[#a6385e] to-[#c6587b] py-2 pl-4 pr-1 text-white sm:pl-5">
        <Image src="/aichatbot.webp" alt="" width={64} height={64} className="h-12 w-12 shrink-0 rounded-full bg-white/20 object-contain" />
        <div className="min-w-0 flex-1"><h2 className="!text-base font-bold !leading-tight tracking-tight sm:!text-lg">{t.title}</h2><p className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-medium text-white/95"><span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[#57e18b]" />{t.subtitle}</p></div>
        <button type="button" onClick={() => onOpenChange(false)} aria-label={t.close} className="relative -top-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white"><FontAwesomeIcon icon={faXmark} className="h-5 w-5" /></button>
      </header>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-[#fceef2] px-3 py-4 sm:px-5">
        <div className="mt-4 flex items-start gap-2"><Image src="/aichatbot.webp" alt="" width={40} height={40} className="h-10 w-10 shrink-0 rounded-full bg-[#f8dce6] object-contain" /><div className="min-w-0 rounded-2xl rounded-tl-sm bg-white p-4 shadow-[0_4px_16px_rgba(18,60,80,0.1)]"><p className="text-sm leading-6 text-[#171717]">{t.welcome}</p></div></div>
        <div className="mt-4 space-y-3 text-sm" aria-live="polite">{items.map((item, index) => <div key={index} className={`flex ${item.role === "user" ? "justify-end" : "justify-start"}`}><p className={`max-w-[88%] whitespace-pre-wrap break-words px-4 py-3 leading-6 shadow-sm ${item.role === "user" ? "rounded-2xl rounded-br-sm bg-[#b93f69] text-white" : "rounded-2xl rounded-bl-sm bg-white text-[#171717]"}`}>{item.text}</p></div>)}{loading && <p className="w-fit rounded-2xl bg-white px-4 py-3 text-[#527183] shadow-sm">{t.loading}</p>}{error && <div role="status" className="rounded-xl bg-red-50 p-3 text-red-700"><p>{error}</p>{failedMessage && <button type="button" onClick={() => void send(failedMessage)} className="mt-2 min-h-11 font-semibold underline focus-visible:outline-2 focus-visible:outline-offset-2">{t.retry}</button>}</div>}<div ref={endRef} /></div>
      </div>
      {(items.length === 0 || suggestionsOpen) && <div id="home-chat-suggestions" className="flex shrink-0 flex-col items-center gap-2 bg-[#fceef2] px-3 pb-2 sm:px-5">{([{label:t.findCar, question:t.findCarQuestion, icon:faMagnifyingGlass},{label:t.openingHours, question:t.openingHoursQuestion, icon:faClock},{label:t.itinerary, question:t.itineraryQuestion, icon:faMapLocationDot}] as const).map(suggestion => <button key={suggestion.label} type="button" disabled={loading} onClick={() => void send(suggestion.question)} className="min-h-9 shrink-0 whitespace-nowrap rounded-full border border-[#e8cbd5] bg-white px-3 py-1 text-left text-xs font-medium text-[#85465d] transition-colors hover:border-[#b93f69] hover:bg-[#fff0f5] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#a6385e]"><FontAwesomeIcon icon={suggestion.icon} aria-hidden="true" className="mr-1.5 text-[#a6385e]" />{suggestion.label}</button>)}<button type="button" onClick={() => { setSuggestionsOpen(false); inputRef.current?.focus(); }} className="min-h-9 shrink-0 whitespace-nowrap rounded-full border border-[#e8cbd5] bg-white px-3 py-1 text-xs font-medium text-[#85465d] hover:border-[#b93f69] hover:bg-[#fff0f5] focus-visible:outline-2 focus-visible:outline-[#a6385e]"><FontAwesomeIcon icon={faCommentDots} aria-hidden="true" className="mr-1.5 text-[#a6385e]" />{t.other}</button></div>}
      <form onSubmit={event => { event.preventDefault(); void send(text); }} className="flex shrink-0 items-center gap-2 border-t border-[#efd9e0] bg-[#fff5f7] p-3 sm:p-4">{items.length > 0 && <button type="button" onClick={() => setSuggestionsOpen(value => !value)} aria-label={suggestionsOpen ? t.closeSuggestions : t.openSuggestions} aria-expanded={suggestionsOpen} aria-controls="home-chat-suggestions" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#a6385e] hover:bg-[#f8dce6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a6385e]"><FontAwesomeIcon icon={faCommentDots} aria-hidden="true" className="h-5 w-5" /></button>}<label htmlFor="home-chat-input" className="sr-only">{t.input}</label><input ref={inputRef} id="home-chat-input" value={text} onChange={e => setText(e.target.value)} maxLength={1000} placeholder={t.input} className="min-h-12 min-w-0 flex-1 rounded-full border border-[#e4cbd4] bg-white px-4 text-sm text-[#56313e] shadow-sm outline-none placeholder:text-[#9d7c88] focus:border-[#b93f69] focus:ring-2 focus:ring-[#b93f69]/20" /><button type="submit" disabled={loading || !text.trim()} aria-label={t.send} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#b93f69] text-white shadow-md hover:brightness-95 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a6385e]"><FontAwesomeIcon icon={faPaperPlane} className="h-5 w-5" /></button></form>
    </section>}
    <button type="button" onClick={() => onOpenChange(!open)} aria-expanded={open} aria-label={open ? t.close : t.open} className="relative flex h-32 w-[50px] items-center justify-center bg-transparent text-[#a6385e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#123c50]">{open ? <FontAwesomeIcon icon={faXmark} className="h-6 w-6" /> : <><Image src="/aichatbot.webp" alt="" width={128} height={128} className="h-32 w-32 max-w-none object-contain motion-safe:animate-[fa-shake_1s_infinite]" /><span aria-hidden="true" className="absolute right-[68px] top-5 hidden w-55 items-center gap-1 rounded-2xl border border-[#efd2dc] bg-[#fff0f5] px-2 py-2.5 text-left text-sm font-semibold leading-5 text-black shadow-[0_4px_14px_rgba(18,60,80,0.12)] after:absolute after:-right-2 after:bottom-3 after:border-y-8 after:border-l-8 after:border-y-transparent after:border-l-[#fff0f5] lg:flex"><Image src="/social-icons/weixin.svg" alt="" width={22} height={22} className="h-[22px] w-[22px] shrink-0" /><span>{t.greeting}</span></span></>}</button>
  </div>;
}
