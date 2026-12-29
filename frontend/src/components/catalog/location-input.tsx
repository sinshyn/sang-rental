"use client";

import { useId, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faAsterisk, faLocationDot } from "@fortawesome/free-solid-svg-icons";
import messages from "@/messages/booking.json";

const locations = [
  "Sân bay quốc tế Đà Nẵng, Đà Nẵng",
  "Ga Đà Nẵng, Đà Nẵng",
  "Bến xe trung tâm Đà Nẵng, Đà Nẵng",
  "Cầu Rồng, Đà Nẵng",
  "Cầu Sông Hàn, Đà Nẵng",
  "Cầu Trần Thị Lý, Đà Nẵng",
  "Chợ Hàn, Đà Nẵng",
  "Chợ Cồn, Đà Nẵng",
  "Bãi biển Mỹ Khê, Đà Nẵng",
  "Công viên Biển Đông, Đà Nẵng",
  "Bảo tàng Điêu khắc Chăm Đà Nẵng",
];

const normalize = (value: string) => value.toLocaleLowerCase("vi").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").trim();

export function LocationInput({ name, label, value, onChange, suggestions }: { name: string; label: string; value: string; onChange: (value: string) => void; suggestions?: string[] }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const query = normalize(value);
  const options = (suggestions ?? locations).filter(location => !query || normalize(location).includes(query)).slice(0, 50);
  const expanded = open && options.length > 0;
  function choose(location: string) { onChange(location); setOpen(false); setActive(-1); }

  return <div className="relative">
    <label htmlFor={id} className="block text-sm customer-field-label text-[#00399b]">{label} <FontAwesomeIcon icon={faAsterisk} aria-hidden="true" className="text-[0.6em] text-red-600" /></label>
    <input id={id} name={name} value={value} onChange={event => { onChange(event.target.value); setOpen(true); setActive(-1); }} onFocus={() => setOpen(true)} onBlur={() => { setOpen(false); setActive(-1); }} onKeyDown={event => {
      if (event.key === "ArrowDown" && options.length) { event.preventDefault(); setOpen(true); setActive(current => Math.min(current + 1, options.length - 1)); }
      else if (event.key === "ArrowUp" && expanded) { event.preventDefault(); setActive(current => Math.max(current - 1, 0)); }
      else if (event.key === "Enter" && expanded && active >= 0) { event.preventDefault(); choose(options[active]); }
      else if (event.key === "Escape") { setOpen(false); setActive(-1); }
    }} required maxLength={500} autoComplete="off" role="combobox" aria-autocomplete="list" aria-expanded={expanded} aria-controls={expanded ? `${id}-list` : undefined} aria-activedescendant={expanded && active >= 0 ? `${id}-${active}` : undefined} placeholder={messages.vi.locationPlaceholder} className="mt-2 block h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-900 outline-none transition hover:border-slate-300 focus:border-[#087ea4] focus:ring-4 focus:ring-[#087ea4]/15" />
    {expanded && <ul id={`${id}-list`} role="listbox" className="absolute z-20 mt-1 max-h-64 w-full overflow-auto rounded-xl border border-slate-200 bg-white p-1 shadow-lg">{options.map((location, index) => <li id={`${id}-${index}`} key={location} role="option" aria-selected={active === index} onMouseDown={event => event.preventDefault()} onClick={() => choose(location)} className="flex cursor-pointer items-start gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-[#eaf6f9] aria-selected:bg-[#eaf6f9]"><FontAwesomeIcon icon={faLocationDot} aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#087ea4]" /><span>{location}</span></li>)}</ul>}
  </div>;
}
