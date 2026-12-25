"use client";

import { useEffect, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowUp, faPhone } from "@fortawesome/free-solid-svg-icons";
import messages from "@/messages/floating-contact.json";

export function FloatingContact({ hotline, zaloUrl }: { hotline: string; zaloUrl: string }) {
  const t = messages.vi;
  const [showTop, setShowTop] = useState(false);
  const returning = useRef(false);

  useEffect(() => {
    let previous = Math.max(0, window.scrollY);
    const onScroll = () => {
      const root = document.documentElement;
      const current = Math.min(Math.max(0, root.scrollHeight - root.clientHeight), Math.max(0, window.scrollY));
      if (returning.current) {
        setShowTop(false);
        returning.current = current > 100;
      } else if (current !== previous || current <= 100) {
        setShowTop(current > 100 && current < previous);
      }
      previous = current;
    };
    const onPageShow = () => { previous = Math.max(0, window.scrollY); returning.current = false; setShowTop(false); };
    const onGesture = () => { returning.current = false; };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pageshow", onPageShow);
    for (const event of ["wheel", "touchstart", "keydown", "pointerdown"]) window.addEventListener(event, onGesture, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pageshow", onPageShow);
      for (const event of ["wheel", "touchstart", "keydown", "pointerdown"]) window.removeEventListener(event, onGesture);
    };
  }, []);

  const backToTop = () => {
    returning.current = true;
    setShowTop(false);
    window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  };
  return <>
    {(zaloUrl || hotline) && <div className="fixed right-[max(8px,env(safe-area-inset-right))] bottom-[max(120px,20vh)] z-30 flex flex-col items-end gap-2">
      {zaloUrl && <a href={zaloUrl} target="_blank" rel="noopener noreferrer" aria-label={t.zalo} title={t.zalo} className="flex h-[50px] w-[50px] items-center justify-center rounded-full bg-[#0068ff] shadow-[0_4px_12px_rgba(0,0,0,.2)] transition-transform hover:-translate-x-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005267] motion-reduce:transition-none"><span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-xs font-bold text-[#0068ff]">Zalo</span></a>}
      {hotline && <a href={`tel:${hotline}`} aria-label={`${t.phone}: ${hotline}`} title={`${t.phone}: ${hotline}`} className="flex h-[50px] w-[50px] items-center justify-center rounded-full bg-[#25c16f] text-white shadow-[0_4px_12px_rgba(0,0,0,.2)] transition-transform hover:-translate-x-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005267] motion-reduce:transition-none"><FontAwesomeIcon icon={faPhone} aria-hidden="true" className="h-5 w-5" /></a>}
    </div>}
    {showTop && <button type="button" onClick={backToTop} aria-label={t.backToTop} title={t.backToTop} className="fixed right-[max(20px,env(safe-area-inset-right))] bottom-[calc(24px+env(safe-area-inset-bottom))] z-30 flex h-12 w-12 items-center justify-center rounded-full text-black transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087e78] motion-reduce:transition-none"><span className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-current bg-transparent"><FontAwesomeIcon icon={faArrowUp} aria-hidden="true" className="h-5 w-5" /></span></button>}
  </>;
}
