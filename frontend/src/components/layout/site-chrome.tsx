"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import messages from "@/messages/booking.json";
import { HomeHeader } from "@/components/home/home-header";
import { BrandMark } from "@/components/layout/brand-mark";

export function SiteChrome({ children, header, footer, logoUrl }: { children: ReactNode; header: ReactNode; footer: ReactNode; logoUrl: string }) {
  const pathname = usePathname();
  const booking = pathname.startsWith("/dat-xe/");
  if (!booking) return <>{pathname === "/" || pathname === "/tai-khoan" ? <HomeHeader logoUrl={logoUrl} /> : header}{children}{footer}</>;
  const t = messages.vi;
  return <div className="booking-page-shell"><header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white"><div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 sm:px-8 lg:px-12"><Link href="/" className="flex items-center gap-2.5"><BrandMark logoUrl={logoUrl} fallback="letter" /><span><span className="block text-base font-bold leading-none text-slate-900">SangRental</span><span className="text-[10px] font-medium uppercase tracking-wider text-slate-400">{t.chromeTagline}</span></span></Link><nav aria-label={t.chromeNavigation} className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex"><Link href="/">{t.chromeHome}</Link><Link href="/xe?family=Motorcycle" className="font-semibold text-teal-700">{t.chromeMotorcycles}</Link><Link href="/xe?family=Car">{t.chromeCars}</Link></nav><div className="flex items-center gap-3"><span className="hidden text-xs font-medium text-slate-400 sm:inline-block">VI • VND</span><Link href="/xe" className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800">{t.chromeOtherVehicles}</Link></div></div></header>{children}<footer className="mt-12 border-t border-slate-200 bg-white"><div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-4 px-4 py-8 text-xs text-slate-500 sm:flex-row sm:px-8 lg:px-12"><p>© {new Date().getFullYear()} SangRental • {t.chromeLocation}</p><div className="flex gap-6"><Link href="/xe?family=Motorcycle">{t.chromeMotorcyclesShort}</Link><Link href="/xe?family=Car">{t.chromeCarsShort}</Link></div></div></footer></div>;
}
