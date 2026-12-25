"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faFilter } from "@fortawesome/free-solid-svg-icons";

export function BookingColumnFilter({ label, active, children }: { label: string; active: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const trigger = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const place = () => { const rect = trigger.current?.getBoundingClientRect(); if (rect) setPosition({ top: rect.bottom + 6, left: Math.max(8, Math.min(rect.left, window.innerWidth - 280)) }); };
    const dismiss = (event: PointerEvent) => { if (!trigger.current?.contains(event.target as Node) && !popup.current?.contains(event.target as Node)) setOpen(false); };
    const keydown = (event: KeyboardEvent) => { if (event.key === "Escape") { setOpen(false); trigger.current?.focus(); } };
    document.addEventListener("pointerdown", dismiss); document.addEventListener("keydown", keydown); window.addEventListener("resize", place); window.addEventListener("scroll", place, true);
    return () => { document.removeEventListener("pointerdown", dismiss); document.removeEventListener("keydown", keydown); window.removeEventListener("resize", place); window.removeEventListener("scroll", place, true); };
  }, [open]);
  return <><button ref={trigger} type="button" aria-label={`Lọc ${label}`} aria-expanded={open} aria-haspopup="dialog" onClick={() => { const rect = trigger.current?.getBoundingClientRect(); if (rect) setPosition({ top: rect.bottom + 6, left: Math.max(8, Math.min(rect.left, window.innerWidth - 280)) }); setOpen(!open); }} className={`inline-flex h-7 w-7 items-center justify-center rounded hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary ${active ? "text-primary" : "text-slate-500"}`}><FontAwesomeIcon icon={faFilter} aria-hidden="true" className="h-3 w-3" /></button>{open && createPortal(<div ref={popup} role="dialog" aria-label={`Lọc ${label}`} style={position} className="fixed z-50 w-64 max-w-[calc(100vw-1rem)] space-y-3 rounded-xl border border-border bg-card p-3 text-sm font-normal normal-case shadow-lg">{children}</div>, document.body)}</>;
}
