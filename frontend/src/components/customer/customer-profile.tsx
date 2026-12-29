"use client";

import Link from "next/link";
import { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowRight, faCarSide, faClipboardList, faEnvelope, faHouse, faLocationDot, faPhone, faRightFromBracket, faUser } from "@fortawesome/free-solid-svg-icons";
import messages from "@/messages/customer-auth.json";
import { CustomerAvatar } from "./customer-avatar";
import { CustomerProfileFields, type ProfileSummary } from "./customer-profile-fields";

const text = messages.vi;

export function CustomerProfile({ username, busy, message, onLogout }: { username: string; busy: boolean; message: string; onLogout: () => void }) {
  const [profileSummary, setProfileSummary] = useState<ProfileSummary | null>(null);
  return <section className="min-h-[650px] bg-[var(--customer-page-background)] px-4 py-8 sm:px-6 sm:py-12">
    <div className="mx-auto max-w-[1360px]">
      <div className="mb-6"><p className="text-sm font-semibold text-[#087ea4]">SangRental</p><h1 className="mt-1 text-2xl font-extrabold text-[#123c50] sm:text-3xl">{text.title}</h1><p className="mt-2 text-sm text-[#536c77]">{text.profileIntro}</p></div>
      <div className="grid items-start gap-5 lg:grid-cols-[220px_minmax(0,1fr)] xl:grid-cols-[240px_minmax(0,1fr)_270px]">
        <nav aria-label={text.title} className="rounded-[24px] border border-[#dfebef] bg-white p-3 shadow-sm">
          <a href="#profile-details" aria-current="page" className="flex min-h-12 items-center gap-3 rounded-xl bg-[#e4f5f7] px-4 text-sm font-bold text-[#005267]"><FontAwesomeIcon icon={faUser} className="w-5" aria-hidden="true" />{text.profileHeading}</a>
          <Link href="/tai-khoan/don-dat-xe" className="mt-1 flex min-h-12 items-center gap-3 rounded-xl px-4 text-sm font-semibold text-[#405c68] hover:bg-[#f0f8f9]"><FontAwesomeIcon icon={faClipboardList} className="w-5" aria-hidden="true" />{text.history}</Link>
          <Link href="/" className="mt-1 flex min-h-12 items-center gap-3 rounded-xl px-4 text-sm font-semibold text-[#405c68] hover:bg-[#f0f8f9]"><FontAwesomeIcon icon={faHouse} className="w-5" aria-hidden="true" />{text.profileHome}</Link>
          <div className="my-2 border-t border-[#e5eef1]" /><button type="button" disabled={busy} onClick={onLogout} className="flex min-h-12 w-full items-center gap-3 rounded-xl px-4 text-left text-sm font-semibold text-[#a43d38] hover:bg-[#fff4f2] disabled:opacity-60"><FontAwesomeIcon icon={faRightFromBracket} className="w-5" aria-hidden="true" />{busy ? text.busy : text.logout}</button>
        </nav>
        <div id="profile-details" className="space-y-5">
          {message && <p role="status" className="text-sm text-[#405c68]">{message}</p>}
          <CustomerProfileFields onSummaryChange={setProfileSummary} />
          <section className="rounded-[24px] border border-[#dfebef] bg-white p-5 shadow-sm sm:p-7"><div className="flex items-start gap-3"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#fff3dd] text-[#bd8226]"><FontAwesomeIcon icon={faClipboardList} className="text-xl" aria-hidden="true" /></span><div><h2 className="text-lg font-extrabold text-[#123c50]">{text.history}</h2><p className="mt-1 text-sm leading-6 text-[#617984]">{text.profileOrdersIntro}</p></div></div><Link href="/tai-khoan/don-dat-xe" className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#005267] px-5 text-sm font-bold text-white hover:bg-[#087ea4]">{text.ordersLink}<FontAwesomeIcon icon={faArrowRight} aria-hidden="true" /></Link></section>
        </div>
        <aside className="order-first rounded-[24px] border border-[#dfebef] bg-white p-5 text-center shadow-sm lg:col-span-2 xl:order-none xl:col-span-1"><CustomerAvatar /><p className="mt-4 break-all text-xl font-extrabold text-[#123c50]">{username}</p><dl className="mt-6 space-y-5 text-left">{([ [faUser, "text-blue-800", text.profileFullName, profileSummary?.fullName], [faEnvelope, "text-amber-500", text.email, profileSummary?.email], [faPhone, "text-green-600", text.profilePhone, profileSummary?.phone], [faLocationDot, "text-red-500", text.profileAddress, profileSummary?.address] ] as const).map(([icon, color, label, value]) => <div key={label} className="flex items-start gap-2"><FontAwesomeIcon icon={icon} aria-hidden="true" className={`mt-1 w-4 shrink-0 ${color}`} /><div className="min-w-0"><dt className="text-sm font-bold text-[#123c50]">{label}</dt><dd className="mt-1 break-words text-sm text-[#617984]">{profileSummary ? value || text.profileSummaryEmpty : text.profileSummaryUnavailable}</dd></div></div>)}</dl><p className="mx-auto mt-2 inline-flex rounded-full bg-[#e7f6f5] px-3 py-1 text-xs font-bold text-[#087e8b]">{text.profileMember}</p><div className="mt-5 border-t border-[#e5eef1] pt-5"><Link href="/#doi-xe" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#b8d9df] px-5 text-sm font-bold text-[#005267] hover:bg-[#f0f8f9]"><FontAwesomeIcon icon={faCarSide} aria-hidden="true" />{text.profileExplore}</Link></div></aside>
      </div>
    </div>
  </section>;
}
