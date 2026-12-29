"use client";

import type { MouseEvent, ReactNode } from "react";
import pricingMessages from "@/messages/pricing.json";

export function InquiryLink({ categoryCode, modelName, className, children }: { categoryCode: string; modelName: string; className?: string; children?: ReactNode }) {
  const params = new URLSearchParams({ inquiryCategory: categoryCode, inquiryModel: modelName });
  const href = `/?${params.toString()}#tu-van`;
  function select(event: MouseEvent<HTMLAnchorElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const section = document.getElementById("tu-van");
    if (!section) return;
    event.preventDefault();
    window.dispatchEvent(new CustomEvent("sangrental:inquiry-selection", { detail: { categoryCode, modelName } }));
    section.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  }
  return <a href={href} onClick={select} className={className ?? "flex min-h-11 min-w-0 flex-1 items-center justify-center rounded-xl bg-[#d1ecff] px-3 py-2 text-center text-sm font-semibold text-[#123c50] hover:bg-[#b9e1fa] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087ea4]"}>{children ?? pricingMessages.vi.contact}</a>;
}
