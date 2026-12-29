"use client";

import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faAsterisk, faCalendar } from "@fortawesome/free-solid-svg-icons";
import messages from "@/messages/booking.json";

const text = messages.vi;
const vietnamNow = () => new Date(Date.now() + 7 * 60 * 60 * 1000);
const dateString = (date: Date) => date.toISOString().slice(0, 10);
const two = (value: number) => String(value).padStart(2, "0");
const quickTimes = ["06:00", "07:00", "08:30", "09:00", "14:00", "18:00"];

export function PickupPicker({ onChange, kind = "pickup", after = "", initialValue = "" }: { onChange: (value: string) => void; kind?: "pickup" | "return"; after?: string; initialValue?: string }) {
  const [now, setNow] = useState(vietnamNow);
  const [month, setMonth] = useState(() => { const initial = initialValue || after; const selected = initial ? new Date(`${initial}:00Z`) : vietnamNow(); const date = Number.isFinite(selected.getTime()) && selected > vietnamNow() ? selected : vietnamNow(); return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1)); });
  const [date, setDate] = useState("");
  const [hour, setHour] = useState("");
  const [minute, setMinute] = useState("");
  const [confirmed, setConfirmed] = useState(initialValue);
  const [open, setOpen] = useState(false);
  useEffect(() => { if (!open) return; const timer = window.setInterval(() => setNow(vietnamNow()), 1000); return () => window.clearInterval(timer); }, [open]);
  const afterTime = after ? Date.parse(`${after}:00Z`) : NaN;
  const minimum = new Date(Math.max(now.getTime(), Number.isFinite(afterTime) ? afterTime : 0) + 60000);
  const minimumDate = dateString(minimum);
  const today = dateString(now);
  const minimumHour = Math.max(6, date === minimumDate ? minimum.getUTCHours() : 0);
  const minimumMinute = date === minimumDate && Number(hour) === minimum.getUTCHours() ? minimum.getUTCMinutes() : 0;
  const complete = date && hour && minute ? `${date}T${hour}:${minute}` : "";
  const valid = Boolean(complete && date >= minimumDate && Number(hour) >= minimumHour && Number(minute) >= minimumMinute && (Number(hour) < 20 || (Number(hour) === 20 && Number(minute) === 0)));
  const firstDay = (month.getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0)).getUTCDate();
  const display = (value: string) => value ? `${value.slice(8, 10)}/${value.slice(5, 7)}/${value.slice(0, 4)} · ${value.slice(11)}` : kind === "pickup" ? text.choosePickup : text.chooseReturn;
  function openPicker() { setNow(vietnamNow()); setDate(confirmed.slice(0, 10)); setHour(confirmed.slice(11, 13)); setMinute(confirmed.slice(14, 16)); setOpen(true); }
  function updateDate(next: string) { setDate(next); setHour(""); setMinute(""); }
  function moveMonth(delta: number) { setMonth(new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + delta, 1))); }
  function validQuick(value: string) { const h = Number(value.slice(0, 2)); const m = Number(value.slice(3)); return Boolean(date && date >= minimumDate && h >= minimumHour && !(date === minimumDate && h === minimum.getUTCHours() && m < minimum.getUTCMinutes())); }
  const choice = "h-9 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-[#e8f5f7] aria-pressed:border-[#087ea4] aria-pressed:bg-[#087ea4] aria-pressed:text-white disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-300 disabled:hover:bg-slate-50";
  return <div className="relative space-y-1.5">
    <span id={`${kind}-label`} className="block text-sm customer-field-label text-[#00399b]">{kind === "pickup" ? text.pickup : text.return} <FontAwesomeIcon icon={faAsterisk} aria-hidden="true" className="text-[0.6em] text-red-600" /></span>
    <button type="button" aria-labelledby={`${kind}-label ${kind}-value`} aria-expanded={open} onClick={() => open ? setOpen(false) : openPicker()} className="flex min-h-[42px] w-full items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-left transition hover:border-slate-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600">
      <FontAwesomeIcon icon={faCalendar} aria-hidden="true" className={`h-4 w-4 shrink-0 ${kind === "pickup" ? "text-emerald-600" : "text-rose-500"}`} />
      <span id={`${kind}-value`} className="min-w-0 flex-1">{confirmed ? <span className="flex items-center justify-between gap-2 text-sm font-semibold tabular-nums text-slate-800"><span>{`${confirmed.slice(8, 10)}/${confirmed.slice(5, 7)}/${confirmed.slice(0, 4)}`}</span><span className="rounded-md bg-slate-100 px-2 py-0.5 font-bold text-slate-900">{confirmed.slice(11)}</span></span> : <span className="block text-sm text-slate-500">{kind === "pickup" ? text.choosePickup : text.chooseReturn}</span>}</span>
    </button>
    <input name={kind} value={confirmed} type="hidden" readOnly />
    {open && <div role="dialog" aria-label={kind === "pickup" ? text.pickup : text.return} onKeyDown={event => { if (event.key === "Escape") setOpen(false); }} className={`fixed inset-x-3 bottom-3 z-30 max-h-[85vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-0 shadow-xl sm:absolute sm:inset-x-auto sm:bottom-auto sm:mt-2 sm:w-[600px] sm:max-w-[calc(100vw-2rem)] ${kind === "return" ? "sm:right-0" : "sm:left-0"}`}>
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3"><div><p className="text-xs font-medium text-slate-500">{kind === "pickup" ? text.pickup : text.return}</p><p className="mt-1 text-sm font-semibold text-slate-900">{display(complete)}</p></div><button type="button" aria-label={text.closePicker} onClick={() => setOpen(false)} className="rounded-lg px-3 py-1 text-xl text-slate-400 hover:bg-slate-100">×</button></div>
      <div className="grid sm:grid-cols-[1.1fr_0.9fr]">
        <div className="p-5 sm:border-r sm:border-slate-100"><div className="mb-3 flex items-center justify-between"><button type="button" aria-label={text.previousMonth} onClick={() => moveMonth(-1)} className="rounded-lg border border-slate-200 px-3 py-1 hover:bg-slate-50">‹</button><strong className="text-sm text-slate-900">{text.month} {month.getUTCMonth() + 1} / {month.getUTCFullYear()}</strong><button type="button" aria-label={text.nextMonth} onClick={() => moveMonth(1)} className="rounded-lg border border-slate-200 px-3 py-1 hover:bg-slate-50">›</button></div>
          <div className="grid grid-cols-7 gap-1 text-center text-xs text-slate-500">{text.weekdays.map(day => <span key={day} className="py-2">{day}</span>)}{Array.from({ length: firstDay }, (_, i) => <span key={`empty-${i}`} />)}{Array.from({ length: days }, (_, i) => { const value = `${month.getUTCFullYear()}-${two(month.getUTCMonth() + 1)}-${two(i + 1)}`; return <button key={value} type="button" disabled={value < minimumDate} aria-label={`${text.day} ${i + 1} ${text.month.toLowerCase()} ${month.getUTCMonth() + 1} ${text.year} ${month.getUTCFullYear()}`} aria-pressed={date === value} onClick={() => updateDate(value)} className={`h-9 rounded-lg text-sm text-slate-700 hover:bg-[#e8f5f7] aria-pressed:bg-[#087ea4] aria-pressed:text-white disabled:cursor-not-allowed disabled:text-slate-300 ${value === today ? "bg-[#eff8fb]" : ""}`}>{i + 1}</button>; })}</div>
          <p className="mt-4 text-xs text-slate-500"><span className="text-[#087ea4]">●</span> {text.selectedDay} <span className="ml-3 text-[#7bc7dd]">○</span> {text.today}</p>
        </div>
        <div className="space-y-4 border-t border-slate-100 p-5 sm:border-t-0"><div><div className="mb-2 flex justify-between text-xs font-semibold text-slate-600"><span>{text.quickTime}</span><span className="text-slate-400">GMT+7</span></div><div className="flex flex-wrap gap-1.5">{quickTimes.map(value => <button key={value} type="button" disabled={!validQuick(value)} aria-pressed={`${hour}:${minute}` === value} onClick={() => { setHour(value.slice(0, 2)); setMinute(value.slice(3)); }} className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-[#e8f5f7] aria-pressed:bg-[#087ea4] aria-pressed:text-white disabled:text-slate-300">{value}</button>)}</div></div>
          <div><div className="mb-2 flex justify-between text-xs font-semibold text-slate-600"><span>{text.hour}</span><span className="text-[#087ea4]">{hour ? `${hour}:${minute || "--"}` : "--:--"}</span></div><div role="group" aria-label={kind === "pickup" ? text.pickupHour : text.returnHour} className="grid max-h-36 grid-cols-4 gap-1.5 overflow-y-auto pr-1">{Array.from({ length: 15 }, (_, index) => { const i = index + 6; return <button key={i} type="button" disabled={!date || i < minimumHour} aria-pressed={hour === two(i)} onClick={() => { setHour(two(i)); setMinute(""); }} className={choice}>{two(i)}</button>; })}</div></div>
          <div><p className="mb-2 text-xs font-semibold text-slate-600">{text.minute}</p><div role="group" aria-label={kind === "pickup" ? text.pickupMinute : text.returnMinute} className="grid grid-cols-4 gap-1.5">{[0, 15, 30, 45].map(i => <button key={i} type="button" disabled={!hour || i < minimumMinute || (hour === "20" && i > 0)} aria-pressed={minute === two(i)} onClick={() => setMinute(two(i))} className={choice}>:{two(i)}</button>)}</div><label className="mt-2 flex items-center gap-2 text-xs text-slate-500">{text.otherMinute}<input type="number" min={minimumMinute} max={hour === "20" ? 0 : 59} value={minute === "" ? "" : Number(minute)} disabled={!hour} onChange={event => { const raw = event.target.value; const n = Number(raw); setMinute(raw !== "" && Number.isInteger(n) && n >= 0 && n <= (hour === "20" ? 0 : 59) ? two(n) : ""); }} className="w-16 rounded-lg border border-slate-200 px-2 py-1 text-sm text-slate-700" /></label></div>
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50 px-5 py-3"><span className="text-xs text-slate-500">{text.vietnamTime}</span><div className="flex gap-2"><button type="button" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-200">{text.cancelPicker}</button><button type="button" disabled={!valid} onClick={() => { setConfirmed(complete); onChange(complete); setOpen(false); }} className="rounded-lg bg-[#087ea4] px-4 py-2 text-sm font-semibold text-white hover:bg-[#08617e] disabled:opacity-50">✓ {text.confirmPicker}</button></div></div>
    </div>}
  </div>;
}
