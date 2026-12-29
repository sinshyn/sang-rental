"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTag, faArrowRightFromBracket, faUserGear, faUserCheck, faClipboardList } from "@fortawesome/free-solid-svg-icons";
import { BrandMark } from "@/components/layout/brand-mark";
import messages from "@/messages/home-hero.json";
import authMessages from "@/messages/customer-auth.json";
import { NotificationService } from "@/lib/notification-service";
import "./home-header-menu.css";

function LoginIcon({ className = "h-5 w-5" }: { className?: string }) {
  return <svg viewBox="0 0 576 512" aria-hidden="true" className={`fill-current ${className}`}><path d="M312 24a56 56 0 1 0 -112 0 56 56 0 1 0 112 0zM107.9 169.8c2.5-6 8.3-9.8 14.8-9.8l33 0-2.7 9.2-30.7 104.3c-8.9 30.3 9 62 39.6 70l124.7 32.5-52.5 118.2c-5.4 12.1 .1 26.3 12.2 31.7s26.3-.1 31.7-12.2L334.3 387c10-22.6-2.6-48.7-26.5-55l-55.4-14.4 26.1-82.7 3.1 6.2c9.5 19 28.9 31 50.1 31l60.2 0c13.3 0 24-10.7 24-24s-10.7-24-24-24l-60.2 0c-3 0-5.8-1.7-7.2-4.4l-29.5-58.9c-14.9-29.8-45.4-48.6-78.7-48.6l-93.8 0c-25.8 0-49.1 15.5-59.1 39.4L33.8 222.8c-5.1 12.2 .7 26.3 12.9 31.4s26.3-.7 31.4-12.9l29.7-71.4zM199 182.8l6.7-22.8 10.7 0c12.1 0 23.3 5.4 30.8 14.5l-41.3 130.9-32-8.3c-4.4-1.1-6.9-5.7-5.7-10L199 182.8zM111.2 391.6c-2.4 6.7-6.5 12.6-12 17.2l-90.7 76c-10.2 8.5-11.5 23.7-3 33.8s23.7 11.5 33.8 3l90.7-76c12-10 21.1-23.1 26.4-37.8l5.2-14.6-11.9-3.1c-12-3.1-23-8.2-32.6-14.9l-5.9 16.4zM452 57.9C464.6 17.8 477.4 16 480 16s15.4 1.8 28 41.9C519.9 96 528 159.1 528 256s-8.1 160-20 198.1c-12.6 40.1-25.4 41.9-28 41.9s-15.4-1.8-28-41.9c-9.1-29-15.9-72.4-18.7-134.1l-48 0c2.8 65.2 10.1 113.8 20.9 148.4 13.5 43 36.6 75.6 73.8 75.6s60.3-32.6 73.8-75.6C567.9 423.3 576 354.4 576 256S567.9 88.7 553.8 43.6C540.3 .6 517.2-32 480-32S419.7 .6 406.2 43.6c-9.9 31.7-16.9 75.2-20.1 132.4l48.1 0c3.2-53.3 9.6-91.7 17.8-118.1z" /></svg>;
}

export function HomeHeader({ logoUrl }: { logoUrl: string }) {
  const t = messages.vi;
  const [open, setOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const accountMenu = useRef<HTMLDivElement>(null);
  const accountButton = useRef<HTMLButtonElement>(null);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const pathname = usePathname();
  useEffect(() => {
    const controller = new AbortController();
    let latestRequest = 0;
    async function checkSession() {
      const request = ++latestRequest;
      try {
        const response = await fetch("/api/customer/auth/session", { cache: "no-store", credentials: "same-origin", signal: controller.signal });
        if (!controller.signal.aborted && request === latestRequest) setSignedIn(response.ok);
      } catch { if (!controller.signal.aborted && request === latestRequest) setSignedIn(false); }
    }
    void checkSession();
    window.addEventListener("customer-session-changed", checkSession);
    window.addEventListener("focus", checkSession);
    return () => { controller.abort(); window.removeEventListener("customer-session-changed", checkSession); window.removeEventListener("focus", checkSession); };
  }, [pathname]);
  useEffect(() => {
    if (!accountOpen) return;
    function outside(event: PointerEvent) { if (!accountMenu.current?.contains(event.target as Node)) setAccountOpen(false); }
    function escape(event: KeyboardEvent) { if (event.key === "Escape") { setAccountOpen(false); accountButton.current?.focus(); } }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, [accountOpen]);
  async function logout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      const csrf = await fetch("/api/customer/csrf-authenticated", { cache: "no-store", credentials: "same-origin" });
      if (!csrf.ok) throw new Error();
      const { requestToken }: { requestToken: string } = await csrf.json();
      const response = await fetch("/api/customer/auth/logout", { method: "POST", credentials: "same-origin", cache: "no-store", headers: { "Content-Type": "application/json", "X-CSRF-TOKEN": requestToken }, body: "{}" });
      if (!response.ok) throw new Error();
      window.location.reload();
    } catch { setLoggingOut(false); await NotificationService.error("error"); }
  }
  function navigateToFleet(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || window.location.pathname !== "/") return;
    const fleet = document.getElementById("doi-xe");
    if (!fleet) return;
    event.preventDefault();
    if (window.location.hash !== "#doi-xe") window.history.pushState(null, "", "/#doi-xe");
    setOpen(false);
    fleet.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" });
  }
  const links = [
    { href: "/", label: t.home },
    { href: "/#uu-dai", label: t.offers },
    { href: "/#tin-tuc", label: t.navNews },
    { href: "/#doi-xe", label: t.navBooking },
  ];
  return <>
    <div className="bg-[#005267] text-white"><div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-2 text-xs sm:px-6"><span className="min-w-0"><FontAwesomeIcon icon={faTag} aria-hidden="true" className="mr-2 text-[#ff793f]" />{t.announcement}</span><span className="hidden shrink-0 sm:inline">{t.currency}</span></div></div>
    <header className="sticky top-0 z-40 border-b border-[#bfc8cd] bg-white">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-4 sm:h-16 sm:px-6 lg:gap-6">
        <Link href="/" className="flex min-w-0 items-center gap-2" onClick={() => setOpen(false)}><BrandMark logoUrl={logoUrl} /><span className="flex min-w-0 flex-col"><span className="text-base font-extrabold leading-none tracking-tight text-[#001e2c] sm:text-xl">Sang<span className="text-[#087ea4]">Rental</span></span><span className="mt-1 truncate text-[9px] font-semibold uppercase tracking-[.15em] text-[#6f787e]">{t.tagline}</span></span></Link>
        <nav aria-label={t.navigation} className="hidden items-center gap-6 text-sm font-semibold text-[#3f484c] lg:flex">{links.map(link => <Link key={`${link.href}-${link.label}`} href={link.href} onClick={link.href === "/#doi-xe" ? navigateToFleet : undefined}>{link.label}</Link>)}</nav>
        <div className="flex shrink-0 items-center gap-2">
          {signedIn === true && <div ref={accountMenu} className="relative">
            <button
  ref={accountButton}
  type="button"
  aria-label={t.account}
  aria-expanded={accountOpen}
  aria-controls="home-account-menu"
  onClick={() => { setAccountOpen(value => !value); setOpen(false); }}
  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#005267] text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087ea4]"
>
  <FontAwesomeIcon icon={faUserCheck} className="!h-6 !w-6" aria-hidden="true" />
</button>
            {accountOpen && <div id="home-account-menu" className="absolute right-0 top-full z-50 mt-2 w-48 rounded-2xl border border-[#dceaf0] bg-[#f2f8fc] p-2 shadow-lg">
              <Link href="/tai-khoan" onClick={() => setAccountOpen(false)} className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-[#345766] hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#087ea4]"><FontAwesomeIcon icon={faUserGear} className="w-4" aria-hidden="true" />{t.account}</Link>
              <Link href="/tai-khoan/don-dat-xe" onClick={() => setAccountOpen(false)} className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-[#345766] hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#087ea4]"><FontAwesomeIcon icon={faClipboardList} className="w-4" aria-hidden="true" />{authMessages.vi.history}</Link>
              <div className="my-1 border-t border-[#cbdce3]" />
              <button type="button" disabled={loggingOut} onClick={() => void logout()} className="group flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold text-[#c0444d] hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#087ea4] disabled:opacity-60"><span className="flex h-5 w-4 shrink-0 items-center justify-center"><span className="hidden lg:inline-flex lg:group-hover:hidden"><FontAwesomeIcon icon={faArrowRightFromBracket} className="w-4" aria-hidden="true" /></span><svg viewBox="290 105 920 850" fill="currentColor" aria-hidden="true" className="block h-5 w-5 max-w-none shrink-0 lg:hidden lg:group-hover:block"><path d="M671 388C650 240 585 120 500 120C390 120 304 310 304 530C304 750 390 938 497 938C560 938 615 870 643 779C640 775 620 805 590 807L574 804C555 840 532 864 505 864C435 864 373 710 373 525C373 340 435 187 505 187C555 187 600 270 623 397Z" /><path d="M524 479L642 478M470 546L673 544M521 612L633 610" fill="none" stroke="currentColor" strokeWidth="21" strokeLinecap="round" /><circle cx="1006" cy="296" r="76" /><path d="M808 347L905 359C945 366 985 385 1006 410L1065 480L1138 424C1160 410 1192 425 1192 450C1192 462 1186 472 1178 478C1140 505 1105 530 1073 547C1058 554 1043 551 1033 542L971 481L907 586L1010 641C1027 652 1032 672 1025 692L962 848C955 866 942 870 928 870C906 870 892 850 896 829L943 694L835 642L791 707C784 716 777 721 766 724L640 752C625 762 608 788 590 788C578 788 574 778 576 766C580 745 588 720 596 703C601 693 608 688 620 685L736 658L867 419L808 410L738 478C730 486 722 487 714 487C697 487 686 473 686 456C686 446 690 438 697 432L777 357C786 349 796 346 808 347Z" /></svg></span>{loggingOut ? authMessages.vi.busy : authMessages.vi.logout}</button>
            </div>}
          </div>}
          {signedIn === false && <Link href="/tai-khoan" className="group hidden min-h-10 items-center justify-center gap-2 rounded-full border border-[#005267] bg-[#005267] px-4 py-2 text-base font-black text-white sm:px-5 lg:inline-flex"><span>{t.login}</span><span className="inline-flex group-hover:hidden"><FontAwesomeIcon icon={faArrowRightFromBracket} aria-hidden="true" className="h-5 w-5 text-white [paint-order:stroke] [stroke-width:20px] stroke-current" /></span><span className="hidden group-hover:inline-flex"><LoginIcon className="h-6 w-6 text-white [paint-order:stroke] [stroke-width:12px] stroke-current" /></span></Link>}
          <button type="button" aria-label={t.navigation} aria-expanded={open} aria-controls="home-mobile-navigation" onClick={() => { setOpen(!open); setAccountOpen(false); }} className="home-menu-toggle lg:hidden"><span className="home-menu-bars" aria-hidden="true"><span /><span /><span /></span></button>
        </div>
      </div>
      <nav id="home-mobile-navigation" aria-label={t.navigation} aria-hidden={!open} inert={!open} data-open={open} className="home-mobile-dropdown lg:hidden">{links.map(link => <Link key={`${link.href}-${link.label}`} href={link.href} onClick={event => { if (link.href === "/#doi-xe") navigateToFleet(event); setOpen(false); }} className="block rounded-lg px-3 py-2.5 text-sm font-semibold text-[#3f484c] hover:bg-[#f1f4f6]">{link.label}</Link>)}{signedIn === false && <Link href="/tai-khoan" onClick={() => setOpen(false)} className="mt-2 flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#005267] px-4 text-base font-black text-white">{t.login}<LoginIcon className="h-6 w-6" /></Link>}</nav>
    </header>
  </>;
}
