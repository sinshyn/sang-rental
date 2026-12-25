import Image from "next/image";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faClock, faEnvelope, faLocationDot, faPhone } from "@fortawesome/free-solid-svg-icons";
import { BrandMark } from "@/components/layout/brand-mark";
import type { PublicSiteSettings } from "@/lib/catalog/api";
import type { CatalogCategory } from "@/lib/catalog/types";
import messages from "@/messages/footer.json";

export function SiteFooter({ logoUrl, settings, categories }: { logoUrl: string; settings: PublicSiteSettings | null; categories: CatalogCategory[] }) {
  const t = messages.vi;
  const address = settings?.displayAddress || (settings?.address && !/^https?:\/\//i.test(settings.address) ? settings.address : "");
  const socials = [
    { name: "Facebook", url: settings?.facebookUrl, icon: "/social-icons/facebook.svg" },
    { name: "Zalo", url: settings?.zaloUrl },
    { name: "YouTube", url: settings?.youtubeUrl, icon: "/social-icons/youtube.svg" },
    { name: "Instagram", url: settings?.instagramUrl, icon: "/social-icons/instagram.svg" },
  ].filter(item => item.url);
  const categoryLinks = categories.length ? categories.map(category => ({ href: `/xe?family=${category.family}&categoryCode=${encodeURIComponent(category.code)}`, label: category.name, key: `${category.family}:${category.code}` })) : [
    { href: "/xe?family=Motorcycle", label: t.motorcycles, key: "motorcycles" },
    { href: "/xe?family=Car", label: t.cars, key: "cars" },
  ];
  const supportLinks = [
    { href: "/#uu-dai", label: t.offers },
    { href: "/#tu-van", label: t.inquiry },
    { href: "/#danh-gia", label: t.reviews },
    { href: "/#lien-he", label: t.contact },
  ];
  const heading = "text-lg font-bold text-white after:mt-3 after:block after:h-1 after:w-12 after:rounded-full after:bg-[#16b8b0]";
  const link = "text-sm text-[#d5dee4] transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#16b8b0]";

  return <footer className="relative overflow-hidden bg-[#17232e] text-[#d5dee4]">
    <div aria-hidden="true" className="pointer-events-none absolute -right-40 -top-48 h-96 w-96 rounded-full border border-[#3a6c70]/25 shadow-[0_0_0_35px_rgba(22,184,176,0.025),0_0_0_70px_rgba(22,184,176,0.02)]" />
    <div className="relative mx-auto max-w-7xl px-4 pb-6 pt-12 sm:px-6 sm:pt-16">
      <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.15fr_1fr_1fr_1.2fr] lg:gap-12">
        <div>
          <Link href="/" className="inline-flex items-center gap-3 text-2xl font-bold text-white"><BrandMark logoUrl={logoUrl} /><span>SangRental</span></Link>
          <p className="mt-5 max-w-xs text-sm leading-6 text-[#b9c8d1]">{t.description}</p>
          {socials.length > 0 && <div className="mt-5 flex flex-wrap gap-3">{socials.map(({ name, url, icon }) => <a key={name} href={url} target="_blank" rel="noopener noreferrer" aria-label={name} title={name} className="flex h-10 w-10 items-center justify-center rounded-full bg-[#22464e] text-[#d5edef] transition-colors hover:bg-[#126875] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16b8b0]">{icon ? <Image src={icon} alt="" width={20} height={20} className="h-5 w-5 brightness-0 invert" /> : <span aria-hidden="true" className="text-[10px] font-bold">Zalo</span>}</a>)}</div>}
        </div>
        <div><h2 className={heading}>{t.categories}</h2><ul className="mt-5 space-y-3">{categoryLinks.map(item => <li key={item.key} className="flex gap-2"><span aria-hidden="true" className="text-[#16b8b0]">•</span><Link className={link} href={item.href}>{item.label}</Link></li>)}<li className="flex gap-2"><span aria-hidden="true" className="text-[#16b8b0]">•</span><Link className={link} href="/xe">{t.allVehicles}</Link></li></ul></div>
        <div><h2 className={heading}>{t.support}</h2><ul className="mt-5 space-y-3">{supportLinks.map(item => <li key={item.href} className="flex gap-2"><span aria-hidden="true" className="text-[#16b8b0]">•</span><Link className={link} href={item.href}>{item.label}</Link></li>)}</ul></div>
        <div><h2 className={heading}>{t.contact}</h2><ul className="mt-5 space-y-4 text-sm leading-6">{address && <li className="flex gap-3"><FontAwesomeIcon icon={faLocationDot} aria-hidden="true" className="mt-1 w-4 shrink-0 text-[#16b8b0]" /><span>{t.address}: {address}</span></li>}{settings?.hotline && <li className="flex gap-3"><FontAwesomeIcon icon={faPhone} aria-hidden="true" className="mt-1 w-4 shrink-0 text-[#16b8b0]" /><span>{t.hotline}: <a href={`tel:${settings.hotline}`} className={link}>{settings.hotline}</a></span></li>}{settings?.email && <li className="flex gap-3"><FontAwesomeIcon icon={faEnvelope} aria-hidden="true" className="mt-1 w-4 shrink-0 text-[#16b8b0]" /><a href={`mailto:${settings.email}`} className={`${link} break-all`}>{settings.email}</a></li>}{settings?.openingHours && <li className="flex gap-3"><FontAwesomeIcon icon={faClock} aria-hidden="true" className="mt-1 w-4 shrink-0 text-[#16b8b0]" /><span>{t.hours}: {settings.openingHours}</span></li>}</ul></div>
      </div>
      <div className="mt-12 border-t border-[#4e6470]/50 pt-6 text-xs leading-5 text-[#a9bac5] sm:mt-14 sm:text-sm">© {new Date().getFullYear()} SangRental · {t.copyright}</div>
    </div>
  </footer>;
}
