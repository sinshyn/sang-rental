"use client";

import { useEffect, useId, useRef, useState } from "react";

function dateValue(date: Date) {
  return `${date.getFullYear().toString().padStart(4, "0")}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function calendarDate(year: number, month: number, day: number) {
  const date = new Date(0);
  date.setFullYear(year, month, day);
  return date;
}

export function InsuranceDatePicker({ name = "insurance", label = "Hạn bảo hiểm" }: { name?: string; label?: string }) {
  const id = useId();
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => { const now = new Date(); return new Date(now.getFullYear(), now.getMonth(), 1); });
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function dismiss(event: PointerEvent) { if (!root.current?.contains(event.target as Node)) setOpen(false); }
    function escape(event: KeyboardEvent) { if (event.key === "Escape") { setOpen(false); trigger.current?.focus(); } }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", dismiss); document.removeEventListener("keydown", escape); };
  }, [open]);

  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const offset = (calendarDate(year, monthIndex, 1).getDay() + 6) % 7;
  const count = calendarDate(year, monthIndex + 1, 0).getDate();
  function choose(date: string) { setValue(date); setOpen(false); trigger.current?.focus(); }

  return <div ref={root} className="relative max-w-60 space-y-1.5">
    <span id={`${id}-label`} className="block text-sm font-medium leading-none text-foreground">{label}</span>
    <input type="hidden" name={name} value={value} />
    <button ref={trigger} type="button" aria-labelledby={`${id}-label ${id}-value`} aria-expanded={open} aria-controls={`${id}-calendar`} onClick={() => setOpen(!open)} className="flex h-10 w-full items-center justify-between rounded-lg border border-input bg-background px-3 text-left text-sm shadow-card hover:border-muted-foreground/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30">
      <span id={`${id}-value`} className={value ? "text-foreground" : "text-muted-foreground"}>{value ? value.split("-").reverse().join("/") : "Chọn ngày"}</span><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 text-muted-foreground"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M7 3v4M17 3v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01M16 17h.01" /></svg>
    </button>
    {open && <div id={`${id}-calendar`} role="group" aria-label={`Chọn ${label.toLowerCase()}`} className="absolute left-0 top-full z-50 mt-2 w-[min(19rem,calc(100vw-3rem))] rounded-xl border border-border bg-card p-4 text-card-foreground shadow-dropdown">
      <div className="flex items-center gap-2">
        <button type="button" aria-label="Tháng trước" disabled={year === 1 && monthIndex === 0} onClick={() => setMonth(calendarDate(year, monthIndex - 1, 1))} className="h-9 w-9 rounded-lg hover:bg-muted disabled:opacity-40">‹</button>
        <select aria-label="Tháng" value={monthIndex} onChange={event => setMonth(calendarDate(year, Number(event.target.value), 1))} className="min-w-0 flex-1 rounded-lg border border-input bg-background p-2 text-sm">{Array.from({ length: 12 }, (_, index) => <option key={index} value={index}>Tháng {index + 1}</option>)}</select>
        <input aria-label="Năm" type="number" min="1" max="9999" value={year} onChange={event => { const next = Number(event.target.value); if (next >= 1 && next <= 9999) { const date = new Date(month); date.setFullYear(next); setMonth(date); } }} className="w-20 rounded-lg border border-input bg-background p-2 text-sm" />
        <button type="button" aria-label="Tháng sau" disabled={year === 9999 && monthIndex === 11} onClick={() => setMonth(calendarDate(year, monthIndex + 1, 1))} className="h-9 w-9 rounded-lg hover:bg-muted disabled:opacity-40">›</button>
      </div>
      <div className="mt-4 grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground">{["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map(day => <span key={day} className="py-2">{day}</span>)}{Array.from({ length: offset }, (_, index) => <span key={`empty-${index}`} />)}{Array.from({ length: count }, (_, index) => { const date = new Date(month); date.setDate(index + 1); const day = dateValue(date); return <button key={day} type="button" aria-label={`${index + 1} tháng ${monthIndex + 1} năm ${year}`} aria-pressed={value === day} onClick={() => choose(day)} className={`h-9 rounded-lg text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${value === day ? "bg-primary font-semibold text-primary-foreground" : "text-foreground hover:bg-muted"}`}>{index + 1}</button>; })}</div>
      <div className="mt-3 flex justify-between border-t border-border pt-3 text-sm font-medium text-primary"><button type="button" onClick={() => choose("")} className="rounded px-2 py-1 hover:bg-muted">Xóa ngày</button><button type="button" onClick={() => { const today = new Date(); setMonth(new Date(today.getFullYear(), today.getMonth(), 1)); choose(dateValue(today)); }} className="rounded px-2 py-1 hover:bg-muted">Hôm nay</button></div>
    </div>}
  </div>;
}

