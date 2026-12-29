"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import type { ReactNode } from "react";
import messages from "@/messages/booking.json";
import { HomeHeader } from "@/components/home/home-header";

export function SiteChrome({ children, footer, logoUrl }: { children: ReactNode; footer: ReactNode; logoUrl: string }) {
  const pathname = usePathname();
  const router = useRouter();
  useEffect(() => {
    const events = new EventSource("/api/home-featured/events");
    let timer: ReturnType<typeof setTimeout> | undefined;
    events.onmessage = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        window.dispatchEvent(new Event("sangrental:site-changed"));
        router.refresh();
      }, 150);
    };
    return () => { clearTimeout(timer); events.close(); };
  }, [router]);
  const booking = pathname.startsWith("/dat-xe/");
  if (!booking) return <><HomeHeader logoUrl={logoUrl} />{children}{footer}</>;
  const t = messages.vi;
  return <div className="booking-page-shell"><HomeHeader logoUrl={logoUrl} />{children}<footer className="mt-12 border-t border-slate-200 bg-white"><div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-4 px-4 py-8 text-xs text-slate-500 sm:flex-row sm:px-8 lg:px-12"><p>© {new Date().getFullYear()} SangRental • {t.chromeLocation}</p><div className="flex gap-6"><Link href="/#doi-xe">{t.chromeMotorcyclesShort}</Link><Link href="/#doi-xe">{t.chromeCarsShort}</Link></div></div></footer></div>;
}
