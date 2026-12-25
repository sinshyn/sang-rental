"use client";

import { useState } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTag, faArrowRight, faBars, faUser, faXmark } from "@fortawesome/free-solid-svg-icons";
import { BrandMark } from "@/components/layout/brand-mark";
import messages from "@/messages/home-hero.json";

export function HomeHeader({ logoUrl }: { logoUrl: string }) {
  const t = messages.vi;
  const [open, setOpen] = useState(false);
  const links = [
    { href: "/", label: t.home },
    { href: "/#uu-dai", label: t.offers },
    { href: "/xe?family=Motorcycle", label: t.motorcycle },
    { href: "/xe?family=Car", label: t.car },
    { href: "/tai-khoan/don-dat-xe", label: t.orders },
  ];
  return <>
    <div className="bg-[#005267] text-white"><div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-2 text-xs sm:px-6"><span className="min-w-0"><FontAwesomeIcon icon={faTag} aria-hidden="true" className="mr-2 text-[#ff793f]" />{t.announcement}</span><span className="hidden shrink-0 sm:inline">{t.currency}</span></div></div>
    <header className="sticky top-0 z-40 border-b border-[#bfc8cd] bg-white">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-4 sm:h-16 sm:px-6 lg:gap-6">
        <Link href="/" className="flex min-w-0 items-center gap-2" onClick={() => setOpen(false)}><BrandMark logoUrl={logoUrl} /><span className="flex min-w-0 flex-col"><span className="text-base font-bold leading-none text-[#181c1e] sm:text-xl">SangRental</span><span className="mt-1 truncate text-[10px] text-[#3f484c] sm:text-xs">{t.tagline}</span></span></Link>
        <nav aria-label={t.navigation} className="hidden items-center gap-6 text-sm font-semibold text-[#3f484c] lg:flex">{links.map(link => <Link key={link.href} href={link.href}>{link.label}</Link>)}</nav>
        <div className="flex shrink-0 items-center gap-2"><Link href="/tai-khoan" aria-label={t.account} className="inline-flex min-h-10 min-w-10 items-center justify-center gap-2 rounded-full border border-[#bfc8cd] bg-[#f1f4f6] px-3 py-2 text-sm font-semibold text-[#181c1e] sm:px-4"><FontAwesomeIcon icon={faUser} aria-hidden="true" className="text-[#005267]" /><span className="hidden sm:inline">{t.account}</span></Link><Link href="/xe" className="hidden items-center gap-2 rounded-full bg-[#005267] px-4 py-2.5 text-sm font-semibold text-white lg:inline-flex">{t.book} <FontAwesomeIcon icon={faArrowRight} aria-hidden="true" /></Link><button type="button" aria-label={t.navigation} aria-expanded={open} aria-controls="home-mobile-navigation" onClick={() => setOpen(!open)} className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#bfc8cd] bg-[#f1f4f6] text-[#005267] lg:hidden"><FontAwesomeIcon icon={open ? faXmark : faBars} aria-hidden="true" /></button></div>
      </div>
      <nav id="home-mobile-navigation" aria-label={t.navigation} hidden={!open} className="border-t border-[#bfc8cd] px-4 py-3 lg:hidden">{links.map(link => <Link key={link.href} href={link.href} onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2.5 text-sm font-semibold text-[#3f484c] hover:bg-[#f1f4f6]">{link.label}</Link>)}<Link href="/xe" onClick={() => setOpen(false)} className="mt-2 flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#005267] px-4 text-sm font-semibold text-white">{t.book}<FontAwesomeIcon icon={faArrowRight} aria-hidden="true" /></Link></nav>
    </header>
  </>;
}
