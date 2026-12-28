"use client";

import { useEffect, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowUp } from "@fortawesome/free-solid-svg-icons";
import messages from "@/messages/floating-contact.json";

export function BackToTop({ hidden = false }: { hidden?: boolean }) {
  const [showTop, setShowTop] = useState(false);
  const returning = useRef(false);
  useEffect(() => {
    let previous = Math.max(0, window.scrollY);
    const onScroll = () => {
      const root = document.documentElement;
      const current = Math.min(Math.max(0, root.scrollHeight - root.clientHeight), Math.max(0, window.scrollY));
      if (returning.current) { setShowTop(false); returning.current = current > 100; }
      else if (current !== previous || current <= 100) setShowTop(current > 100 && current < previous);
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
  const label = messages.vi.backToTop;
  return showTop && !hidden ? <button type="button" onClick={backToTop} aria-label={label} title={label} className="back-to-top"><span className="back-to-top-box" aria-hidden="true">{[0, 1].map(index => <span className="back-to-top-arrow" key={index}><FontAwesomeIcon icon={faArrowUp} className="h-5 w-5" /></span>)}</span></button> : null;
}
