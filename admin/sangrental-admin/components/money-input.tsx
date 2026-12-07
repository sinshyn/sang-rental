"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";

function displayMoney(raw: string) {
  const [integer, fraction] = raw.split(".");
  return integer.replace(/\B(?=(\d{3})+(?!\d))/g, ".") + (fraction === undefined ? "" : `,${fraction}`);
}

export function MoneyInput({ name, label, defaultValue = "" }: { name: string; label: string; defaultValue?: string }) {
  const [display, setDisplay] = useState(() => displayMoney(defaultValue));
  const [raw, setRaw] = useState(defaultValue);
  return <>
    <Input label={label} type="text" inputMode="decimal" autoComplete="off" required value={display}
      onChange={event => {
        const input = event.currentTarget;
        const value = input.value;
        const valid = /^\d[\d.]*,?\d{0,2}$/.test(value) && (value.match(/,/g) ?? []).length <= 1;
        const [integer, fraction] = value.split(",");
        const digits = integer.replace(/\./g, "");
        const canonical = digits + (fraction ? `.${fraction}` : "");
        const positive = /[1-9]/.test(canonical);
        input.setCustomValidity(!value || (valid && digits.length <= 17 && positive) ? "" : "Nhập số tiền lớn hơn 0, tối đa hai chữ số sau dấu phẩy.");
        setRaw(valid && digits.length <= 17 && positive ? canonical : "");
        if (!valid || digits.length > 17) { setDisplay(value); return; }
        const before = value.slice(0, input.selectionStart ?? value.length).replace(/\./g, "").length;
        const formatted = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".") + (fraction === undefined ? "" : `,${fraction}`);
        setDisplay(formatted);
        requestAnimationFrame(() => {
          let position = 0, significant = 0;
          while (position < formatted.length && significant < before) { if (formatted[position] !== ".") significant++; position++; }
          input.setSelectionRange(position, position);
        });
      }} />
    <input type="hidden" name={name} value={raw} />
  </>;
}
