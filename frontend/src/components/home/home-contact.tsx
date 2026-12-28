import type { ReactNode } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBuilding, faClock, faEnvelope, faLocationDot, faPhone } from "@fortawesome/free-solid-svg-icons";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import type { PublicSiteSettings } from "@/lib/catalog/api";
import messages from "@/messages/home-contact.json";

function ContactItem({ icon, label, color, children }: { icon: IconDefinition; label: string; color: string; children: ReactNode }) {
  return <div className="flex items-start gap-4"><span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${color}`}><FontAwesomeIcon icon={icon} aria-hidden="true" /></span><div className="min-w-0"><dt className="text-xs font-semibold text-[#3f484c]">{label}</dt><dd className="mt-1 break-words text-sm leading-6 text-[#181c1e]">{children}</dd></div></div>;
}

export function HomeContact({ settings, mapQuery, mapLink, mapsEmbedKey, children }: { settings: PublicSiteSettings | null; mapQuery?: string; mapLink?: string; mapsEmbedKey?: string; children: ReactNode }) {
  const t = messages.vi;
  const socialLinks = [
    { name: "Facebook", url: settings?.facebookUrl, icon: "/social-icons/facebook.svg" },
    { name: "Zalo", url: settings?.zaloUrl },
    { name: "YouTube", url: settings?.youtubeUrl, icon: "/social-icons/youtube.svg" },
    { name: "Instagram", url: settings?.instagramUrl, icon: "/social-icons/instagram.svg" },
  ].filter(({ url }) => url);
  const displayAddress = settings?.displayAddress || (settings?.address && !/^https?:\/\//i.test(settings.address) ? settings.address : "");
  const mapUrl = mapQuery ? mapsEmbedKey ? `https://www.google.com/maps/embed/v1/place?${new URLSearchParams({ key: mapsEmbedKey, q: mapQuery })}` : `https://www.google.com/maps?${new URLSearchParams({ q: mapQuery, z: "16", output: "embed" })}` : null;
  const hasContact = Boolean(settings?.companyName?.trim() || settings?.taxCode?.trim() || displayAddress || settings?.hotline || settings?.email || settings?.openingHours || socialLinks.length);
  return <section id="lien-he" className="border-t border-[#d5e6ed] bg-[#f5faff] py-8 sm:py-12 lg:py-16"><div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6">
    <div className={`grid items-stretch gap-6 ${hasContact ? "lg:grid-cols-[0.8fr_1.2fr]" : ""}`}>
      {hasContact && <div className="min-w-0 rounded-3xl border border-[#d5e6ed] bg-white p-5 shadow-sm sm:p-8"><h2 className="!text-xl font-bold !leading-snug text-[#123c50] sm:!text-2xl">{t.eyebrow}</h2><span aria-hidden="true" className="mt-3 block h-1 w-12 rounded-full bg-[#16b8b0]" />{settings?.companyName?.trim() && <p className="mt-5 break-words text-base font-bold leading-6 text-[#123c50]">{settings.companyName}</p>}<dl className="mt-6 space-y-5">
        {settings?.taxCode?.trim() && <ContactItem icon={faBuilding} label={t.taxCode} color="bg-[#e7f4fa] text-[#087ea4]">{settings.taxCode}</ContactItem>}
        {displayAddress && <ContactItem icon={faLocationDot} label={t.location} color="bg-[#fff0ed] text-[#cf5546]"><a href={mapLink || `https://www.google.com/maps/search/?${new URLSearchParams({ api: "1", query: displayAddress })}`} target="_blank" rel="noopener noreferrer" className="hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005267]">{displayAddress}</a></ContactItem>}
        {settings?.hotline && <ContactItem icon={faPhone} label={t.phone} color="bg-[#e7f7ee] text-[#16855c]"><a className="font-bold text-[#c62828] hover:underline" href={`tel:${settings.hotline}`}>{settings.hotline}</a></ContactItem>}
        {settings?.email && <ContactItem icon={faEnvelope} label={t.email} color="bg-[#fff4df] text-[#ba7410]"><a className="font-bold text-[#c62828] hover:underline" href={`mailto:${settings.email}`}>{settings.email}</a></ContactItem>}
        {settings?.openingHours && <ContactItem icon={faClock} label={t.hours} color="bg-[#eeeefe] text-[#625ac4]">{settings.openingHours}</ContactItem>}
      </dl>{socialLinks.length > 0 && <div className="mt-6 flex flex-wrap justify-center gap-2">{socialLinks.map(({ name, url, icon }) => <a key={name} href={url} target="_blank" rel="noopener noreferrer" aria-label={name} title={name} className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#e9f5f8] text-[#0d4fc9] hover:bg-[#d9eef3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0d4fc9]">{icon ? <span aria-hidden="true" className="h-5 w-5 bg-current [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]" style={{ maskImage: `url("${icon}")` }} /> : <span aria-hidden="true" className="text-xs font-bold">Zalo</span>}</a>)}</div>}</div>}
      {children}
    </div>
    {mapUrl && <div className="relative h-[280px] overflow-hidden rounded-3xl border border-[#d5e6ed] bg-white shadow-sm md:h-[360px]"><iframe title={t.mapTitle} className="absolute inset-0 block h-full w-full border-0" loading="lazy" referrerPolicy="strict-origin-when-cross-origin" src={mapUrl} /></div>}
  </div></section>;
}
