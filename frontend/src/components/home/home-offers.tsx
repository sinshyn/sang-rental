import Image from "next/image";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowRight, faBolt, faCalendar, faCheck, faCrown, faGift, faHeadset, faIdCard, faTruckFast } from "@fortawesome/free-solid-svg-icons";
import messages from "@/messages/home-offers.json";
import type { PublicSiteSettings } from "@/lib/catalog/api";

export function HomeOffers({ settings }: { settings: PublicSiteSettings | null }) {
  const t = messages.vi;
  const offers = [
    { tag: settings?.offerOneTag || t.shortTag, title: settings?.offerOneTitle || t.shortTitle, details: settings?.offerOneDescription ? [settings.offerOneDescription] : t.shortDetails, percent: settings?.offerOnePercent ?? 5, dark: false, image: "/images/offer-scooter.png" },
    { tag: settings?.offerTwoTag || t.longTag, title: settings?.offerTwoTitle || t.longTitle, details: settings?.offerTwoDescription ? [settings.offerTwoDescription] : t.longDetails, percent: settings?.offerTwoPercent ?? 20, dark: true, image: "/images/offer-car.png" },
  ];
  return <section id="uu-dai" className="overflow-hidden bg-[var(--customer-page-background)] py-8 sm:py-12 lg:py-14"><div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
    <div className="grid gap-5 md:grid-cols-2">{offers.map(({tag,title,details,percent,dark,image}, index) => {
      const customImage = index === 0 ? settings?.offerOneImageUrl : settings?.offerTwoImageUrl;
      if (customImage) return <Link key={index} href="/#doi-xe" className="block self-start focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087ea4]"><Image src={customImage} alt={index === 0 ? t.offerImageOneAlt : t.offerImageTwoAlt} width={1200} height={800} unoptimized sizes="(max-width: 767px) 100vw, 50vw" className="h-auto w-full rounded-lg" /></Link>;
      return <article key={index} className={`relative isolate flex min-h-[350px] flex-col overflow-hidden rounded-[30px] border-2 px-5 pb-5 pt-6 shadow-[0_7px_18px_rgba(12,57,75,0.13)] sm:min-h-[400px] sm:px-7 sm:pb-7 ${dark ? "border-white bg-gradient-to-br from-[#008b91] via-[#005e68] to-[#004953] text-white" : "border-[#f3cfbb] bg-gradient-to-br from-white via-[#fffaf6] to-[#ffe7d2] text-[#0b2d45]"}`}>
        <div aria-hidden="true" className={`absolute -bottom-20 -right-16 -z-10 h-64 w-64 rounded-full ${dark ? "bg-[#0da5a1]/30" : "bg-[#ffc99f]/50"}`} />
        <div className="flex max-w-[65%] flex-wrap items-center gap-2"><div className={`inline-flex items-center gap-3 rounded-2xl px-3 py-2 text-sm font-extrabold sm:text-base ${dark ? "bg-[#007f89] text-white" : "bg-[#fff0e4] text-[#a74112]"}`}><FontAwesomeIcon icon={faCalendar} aria-hidden="true" className={`h-6 w-6 shrink-0 ${dark ? "text-[#ffe665]" : "text-[#df6d1b]"}`} /><span>{tag}</span></div>{dark && <span className="inline-flex items-center gap-1 rounded-full bg-[#ffdf47] px-3 py-1 text-[10px] font-black uppercase text-[#163b48]"><FontAwesomeIcon icon={faCrown} aria-hidden="true" />{t.bestOffer}</span>}</div>
        <div className={`absolute right-3 top-3 max-w-[37%] rotate-3 rounded-2xl px-3 py-2 text-center font-black shadow-lg sm:right-5 sm:px-5 ${dark ? "border-4 border-[#ffd63b] bg-[#ffe45e] text-[#a61c0c]" : "border-4 border-[#ff8a73] bg-[#d92720] text-[#ffe66b]"}`}><span className="block text-[10px] uppercase sm:text-xs">{dark ? t.longDiscountLabel : t.discountLabel}</span><span className="block text-2xl leading-none sm:text-4xl">{percent}%{!dark && <FontAwesomeIcon icon={faBolt} aria-hidden="true" className="ml-1 text-[#ffe000]" />}</span></div>
        <h3 className="mt-5 max-w-[90%] text-2xl font-black leading-tight tracking-tight sm:text-3xl">{title.replaceAll("{percent}", `${percent}%`)}</h3>
        <div className="mt-4 mb-5 grid grid-cols-[minmax(0,1fr)_minmax(75px,30%)] items-end gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(110px,32%)]"><ul className={`min-w-0 space-y-2 text-sm leading-6 sm:text-base ${dark ? "text-[#e4f8f6]" : "text-[#395266]"}`}>{details.map((detail, detailIndex) => <li key={detailIndex} className="flex items-start gap-2"><FontAwesomeIcon icon={faCheck} aria-hidden="true" className={`mt-1 shrink-0 rounded-full p-1 ${dark ? "bg-[#75d99b] text-white" : "bg-[#ec801f] text-white"}`} /><span>{detail.replaceAll("{percent}", `${percent}%`)}</span></li>)}</ul><Image src={image} alt="" width={320} height={260} className="pointer-events-none h-auto w-full object-contain" /></div>
        <Link href="/#doi-xe" className={`relative mt-auto flex min-h-12 w-[min(100%,27rem)] items-center justify-center gap-3 rounded-full px-4 py-3 text-center text-sm font-extrabold focus-visible:outline-2 focus-visible:outline-offset-2 sm:text-base ${dark ? "bg-gradient-to-b from-[#ffe76d] to-[#ffc800] text-[#073645] hover:brightness-105 focus-visible:outline-white" : "border-2 border-[#ed742e] bg-white/90 text-[#ae310e] hover:bg-[#fff1e5] focus-visible:outline-[#ae310e]"}`}>{(dark ? t.longButton : t.shortButton).replaceAll("{percent}", `${percent}%`)}<FontAwesomeIcon icon={faArrowRight} aria-hidden="true" /></Link>
      </article>;
    })}</div>
  </div></section>;
}

export function HomeBenefits() {
  const t = messages.vi;
  const benefits = [
    { icon: faTruckFast, title: t.benefitDeliveryTitle, badge: t.benefitDeliveryBadge, description: t.benefitDeliveryDescription, tone: "orange" },
    { icon: faIdCard, title: t.benefitPaperworkTitle, badge: t.benefitPaperworkBadge, description: t.benefitPaperworkDescription, tone: "green" },
    { icon: faGift, title: t.benefitAccessoriesTitle, badge: t.benefitAccessoriesBadge, description: t.benefitAccessoriesDescription, tone: "coral" },
    { icon: faHeadset, title: t.supportTitle, badge: t.supportBadge, description: t.benefitSupportDescription, tone: "blue" },
  ];
  const badges: Record<string, string> = { orange: "bg-[#ffe6d3] text-[#b94b15]", green: "bg-[#d4f3ed] text-[#176f64]", coral: "bg-[#fce8e0] text-[#c55433]", blue: "bg-[#e0f0f2] text-[#196778]" };
  return <div className="relative z-10 mx-auto -mt-4 max-w-[1440px] px-4 sm:-mt-5 sm:px-6 lg:px-8"><div className="rounded-[22px] border border-[#d9e7e9] bg-[#fbfdfd] px-4 py-3 shadow-[0_5px_14px_rgba(18,60,80,0.12)] sm:px-5 sm:py-4 lg:px-6">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-3 sm:gap-5">
        <span className="inline-flex items-center gap-2 rounded-full bg-[#278b98] px-4 py-2 text-xs font-extrabold text-white sm:text-sm"><FontAwesomeIcon icon={faGift} aria-hidden="true" />{t.benefitLabel}</span>
        <span aria-hidden="true" className="hidden h-7 w-px bg-[#d9e7e9] sm:block" />
        <h3 className="text-lg font-bold leading-tight text-[#123c50] sm:text-xl lg:text-2xl">{t.benefitHeading}</h3>
      </div>
      <span className="rounded-full border-2 border-white bg-gradient-to-r from-[#1D4ED8] to-[#0284C7] px-4 py-2 text-sm font-bold text-white shadow-[0_5px_14px_rgba(255,143,0,0.28)] sm:text-base">{t.benefitValueCompact}</span>
    </div>
    <div className="mt-3 grid gap-y-3 sm:grid-cols-2 xl:grid-cols-4">
      {benefits.map(({ icon, title, badge, description, tone }, index) => <div key={title} className={`flex min-w-0 items-center gap-2 sm:px-3 ${index > 0 ? "xl:border-l xl:border-[#dce9eb]" : "sm:pl-0"}`}>
        <span className={`flex h-10 w-8 shrink-0 items-center justify-center ${tone === "coral" ? "text-[#e77b57]" : tone === "blue" ? "text-[#e05252]" : tone === "orange" ? "text-[#55b8d9]" : "text-[#278593]"}`}><FontAwesomeIcon icon={icon} className="text-base" aria-hidden="true" /></span>
        <div className="min-w-0"><div className="flex flex-wrap items-center gap-x-1 gap-y-1 sm:flex-nowrap"><h4 className="whitespace-nowrap text-sm font-bold leading-tight text-[#123c50]">{title}</h4><span aria-hidden="true" className="text-xs text-[#a8b9bc]">&bull;</span><span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ${badges[tone]}`}>{badge}</span></div><p className="mt-0.5 text-sm leading-5 text-[#50606a]">{description}</p></div>
      </div>)}
    </div>
  </div></div>;
}
