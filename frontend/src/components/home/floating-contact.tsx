"use client";

import { useState } from "react";
import Image from "next/image";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPhone } from "@fortawesome/free-solid-svg-icons";
import messages from "@/messages/floating-contact.json";
import { HomeChat } from "@/components/home/home-chat";
import { BackToTop } from "@/components/layout/back-to-top";

export function FloatingContact({ hotline, zaloUrl }: { hotline: string; zaloUrl: string }) {
  const t = messages.vi;
  const [chatOpen, setChatOpen] = useState(false);
  return <>
    <div className="fixed right-[max(8px,env(safe-area-inset-right))] bottom-[max(120px,20vh)] z-30 flex flex-col items-end gap-2">
     {zaloUrl && <a href={zaloUrl} target="_blank" rel="noopener noreferrer" aria-label={t.zalo} title={t.zalo} className="flex h-[50px] w-[50px] items-center justify-center transition-transform hover:-translate-x-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005267] motion-reduce:transition-none"><span className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full shadow-[0_4px_12px_rgba(0,0,0,.2)]"><Image src="/social-icons/zalo.webp" alt="" width={48} height={48} className="h-full w-full object-cover" /></span></a>}
      {hotline && <a href={`tel:${hotline}`} aria-label={`${t.phone}: ${hotline}`} title={`${t.phone}: ${hotline}`} className="flex h-[50px] w-[50px] items-center justify-center text-white transition-transform hover:-translate-x-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005267] motion-reduce:transition-none"><span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#25c16f] shadow-[0_4px_12px_rgba(0,0,0,.2)]"><FontAwesomeIcon icon={faPhone} aria-hidden="true" className="!h-7 !w-7" /></span></a>}
      <HomeChat open={chatOpen} onOpenChange={setChatOpen} />
    </div>
    <BackToTop hidden={chatOpen} />
  </>;
}
