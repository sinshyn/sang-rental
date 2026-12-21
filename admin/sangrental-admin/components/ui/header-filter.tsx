"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

export function HeaderFilter({ label, options, value, onApply }: { label: string; options: { value: string; label: string }[]; value: string[]; onApply: (value: string[]) => void }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<string[]>([]);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const trigger = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    function dismiss(event: PointerEvent) {
      if (!trigger.current?.contains(event.target as Node) && !popup.current?.contains(event.target as Node)) setOpen(false);
    }
    function keydown(event: KeyboardEvent) { if (event.key === "Escape") { setOpen(false); trigger.current?.focus(); } }
    function reposition() {
      const rect = trigger.current?.getBoundingClientRect();
      if (rect) setPosition({ top: rect.bottom + 6, left: Math.max(8, Math.min(rect.left, window.innerWidth - 264)) });
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", keydown);
    window.addEventListener("resize", reposition);
    window.addEventListener("scroll", reposition, true);
    return () => { document.removeEventListener("pointerdown", dismiss); document.removeEventListener("keydown", keydown); window.removeEventListener("resize", reposition); window.removeEventListener("scroll", reposition, true); };
  }, [open]);
  function toggle() {
    if (!open) {
      const rect = trigger.current?.getBoundingClientRect();
      if (rect) setPosition({ top: rect.bottom + 6, left: Math.max(8, Math.min(rect.left, window.innerWidth - 264)) });
      setDraft(value);
    }
    setOpen(!open);
  }
  return <><button ref={trigger} type="button" onClick={toggle} aria-label={`Lọc ${label}`} aria-expanded={open} aria-haspopup="dialog" className={`inline-flex h-7 w-7 items-center justify-center rounded-md hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary ${value.length ? "text-primary" : "text-muted-foreground"}`}><svg aria-hidden="true" viewBox="0 0 512 512" className="h-3 w-3" fill="currentColor"><path d="M3.9 54.9C-4.2 35.2 10.3 13.7 31.6 13.7h448.8c21.3 0 35.8 21.5 27.7 41.2-1.5 3.7-3.7 7.1-6.5 10L320 270.8v146.3c0 10.7-5.3 20.6-14.2 26.6l-64 42.7c-21.3 14.2-49.8-1.1-49.8-26.6v-189L10.4 64.9c-2.8-2.9-5-6.3-6.5-10z" /></svg></button>{open && createPortal(<div ref={popup} role="dialog" aria-label={`Lọc ${label}`} style={{ top: position.top, left: position.left }} className="fixed z-50 w-64 max-w-[calc(100vw-1rem)] rounded-xl border border-border bg-card text-sm normal-case font-normal shadow-lg"><div className="max-h-60 space-y-1 overflow-y-auto p-3">{options.map(option => <label key={option.value} className="flex cursor-pointer items-center gap-2 rounded px-1 py-1.5 hover:bg-muted"><input type="checkbox" checked={draft.includes(option.value)} onChange={event => { const checked = event.currentTarget.checked; setDraft(current => checked ? [...current, option.value] : current.filter(item => item !== option.value)); }} className="h-4 w-4 accent-primary" /><span>{option.label}</span></label>)}{options.length === 0 && <p className="text-muted-foreground">Không có lựa chọn.</p>}</div><div className="flex justify-between border-t border-border p-2"><button type="button" className="rounded px-2 py-1 text-muted-foreground hover:bg-muted" onClick={() => { onApply([]); setOpen(false); }}>Bỏ lọc</button><button type="button" className="rounded bg-primary px-3 py-1 text-primary-foreground" onClick={() => { onApply(draft); setOpen(false); }}>Đồng ý</button></div></div>, document.body)}</>;
}

