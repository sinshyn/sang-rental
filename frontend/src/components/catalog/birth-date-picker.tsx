"use client";

import { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCalendarDays } from "@fortawesome/free-solid-svg-icons";
import messages from "@/messages/booking.json";

const text = messages.vi;
const two = (n: number) => String(n).padStart(2, "0");
const todayVietnam = () => new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);

export function BirthDatePicker() {
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => Number(todayVietnam().slice(5, 7)));
  const [year, setYear] = useState(() => Number(todayVietnam().slice(0, 4)));
  const today = todayVietnam();
  const currentYear = Number(today.slice(0, 4));
  const firstDay = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const selectClass = "rounded-lg border border-slate-200 bg-white px-2 py-2 text-sm font-medium text-[#123c50] focus-visible:outline-2 focus-visible:outline-[#087ea4]";

  return <div className="relative space-y-2">
    <span id="birth-date-label">{text.dateOfBirth}</span>
    <button type="button" aria-labelledby="birth-date-label birth-date-value" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-[60px] w-full items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-[#123c50] transition hover:border-[#087ea4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087ea4]">
      <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#eaf6f9] text-[#087ea4]"><FontAwesomeIcon icon={faCalendarDays} className="h-4 w-4" /></span>
      <span id="birth-date-value" className={value ? "text-sm font-bold tabular-nums" : "text-sm text-slate-500"}>{value ? `${value.slice(8, 10)}/${value.slice(5, 7)}/${value.slice(0, 4)}` : text.chooseBirthDate}</span>
    </button>
    <input name="dateOfBirth" type="hidden" value={value} />
    {open && <div role="dialog" aria-label={text.dateOfBirth} onKeyDown={event => { if (event.key === "Escape") setOpen(false); }} className="absolute z-30 mt-2 w-full min-w-[280px] max-w-[340px] rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
      <div className="mb-4 flex items-center gap-2">
        <select aria-label={text.month} value={month} onChange={event => setMonth(Number(event.target.value))} className={`${selectClass} flex-1`}>{Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{text.month} {i + 1}</option>)}</select>
        <select aria-label={text.year} value={year} onChange={event => setYear(Number(event.target.value))} className={selectClass}>{Array.from({ length: currentYear - 1899 }, (_, i) => <option key={currentYear - i} value={currentYear - i}>{currentYear - i}</option>)}</select>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs text-slate-500">
        {text.weekdays.map(day => <span key={day} className="py-2">{day}</span>)}
        {Array.from({ length: firstDay }, (_, i) => <span key={`empty-${i}`} />)}
        {Array.from({ length: days }, (_, i) => { const day = `${year}-${two(month)}-${two(i + 1)}`; return <button key={day} type="button" disabled={day > today} aria-label={`${text.day} ${i + 1} ${text.month.toLowerCase()} ${month} ${text.year} ${year}`} aria-pressed={value === day} onClick={() => { setValue(day); setOpen(false); }} className="h-9 rounded-lg text-sm text-slate-700 hover:bg-[#e8f5f7] aria-pressed:bg-[#087ea4] aria-pressed:text-white disabled:cursor-not-allowed disabled:text-slate-300">{i + 1}</button>; })}
      </div>
      <div className="mt-4 flex justify-between border-t border-slate-100 pt-3"><button type="button" onClick={() => { setValue(""); setOpen(false); }} className="rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100">{text.clearBirthDate}</button><button type="button" onClick={() => setOpen(false)} className="rounded-lg bg-[#087ea4] px-4 py-2 text-sm font-semibold text-white hover:bg-[#08617e]">{text.done}</button></div>
    </div>}
  </div>;
}
