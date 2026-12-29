"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import messages from "@/messages/booking.json";
import accountMessages from "@/messages/customer-auth.json";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faAsterisk, faPlus, faTrashCan, faXmark } from "@fortawesome/free-solid-svg-icons";
import { NotificationService } from "@/lib/notification-service";

export type BookingDocumentFiles = { identity: File | null; license: File | null };
type DocumentKind = keyof BookingDocumentFiles;

function useFilePreview(file: File | null) {
  const [preview, setPreview] = useState<{ file: File; url: string } | null>(null);
  useEffect(() => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => { if (typeof reader.result === "string") setPreview({ file, url: reader.result }); };
    reader.readAsDataURL(file);
    return () => { reader.onload = null; if (reader.readyState === FileReader.LOADING) reader.abort(); };
  }, [file]);
  return file && preview?.file === file ? preview.url : null;
}

export function BookingDocumentFields({ files, onChange }: { files: BookingDocumentFiles; onChange: (kind: DocumentKind, file: File | null) => void }) {
  const t = messages.vi;
  const accountText = accountMessages.vi;
  const identityPreview = useFilePreview(files.identity);
  const licensePreview = useFilePreview(files.license);
  const [preview, setPreview] = useState<{ label: string; url: string } | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (preview && element && !element.open) element.showModal();
    else if (!preview && element?.open) element.close();
  }, [preview]);
  const fields: { kind: DocumentKind; label: string; url: string | null }[] = [
    { kind: "identity", label: accountText.profileIdentityFront, url: identityPreview },
    { kind: "license", label: accountText.profileDrivingLicense, url: licensePreview },
  ];
  async function remove(kind: DocumentKind) {
    if (await NotificationService.confirm({ message: "confirm" })) onChange(kind, null);
  }
  return <div className="space-y-3.5 border-t border-slate-100 pt-4"><div><p className="text-xs font-bold uppercase tracking-wider text-slate-600">{t.documentsTitle}</p><p className="mt-0.5 text-xs text-slate-400">{t.documentsHelp}</p></div>
    <div className="grid gap-5 sm:grid-cols-2">{fields.map(({ kind, label, url }) => <div key={kind}>
      <p className="text-sm customer-field-label text-[#00399b]">{label} <FontAwesomeIcon icon={faAsterisk} aria-hidden="true" className="text-[0.6em] text-red-600" /></p>
      <div className="group relative mt-3 aspect-[1.586/1] w-full overflow-hidden rounded-2xl border border-[#cfe0e6] bg-white">
        {files[kind] && url ? <><button type="button" onClick={() => setPreview({ label, url })} aria-label={`${accountText.profileDocumentView}: ${label}`} className="relative h-full w-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#087ea4]"><Image src={url} alt={label} fill unoptimized sizes="(min-width: 640px) 350px, 100vw" className="object-contain" /></button>
          <button type="button" onClick={() => { void remove(kind); }} aria-label={`${accountText.profileDocumentDelete}: ${label}`} className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center text-[#a43d38] transition-opacity focus-visible:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#a43d38] sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 [@media(hover:none)]:opacity-100"><FontAwesomeIcon icon={faTrashCan} aria-hidden="true" /></button></> :
          <label className="relative flex h-full w-full cursor-pointer items-center justify-center has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-[-4px] has-[:focus-visible]:outline-[#087ea4]">
            <Image src={kind === "identity" ? "/images/identity-card-placeholder.jpg" : "/images/driving-license-placeholder.jpg"} alt="" fill unoptimized sizes="(min-width: 640px) 350px, 100vw" className="object-contain" />
            <span className="relative flex h-12 w-12 items-center justify-center rounded-full bg-white/95 text-[#087ea4] shadow-md transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 [@media(hover:none)]:opacity-100"><FontAwesomeIcon icon={faPlus} className="text-2xl" aria-hidden="true" /></span>
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={event => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ""; if (file) onChange(kind, file); }} aria-label={`${accountText.profileChooseImage}: ${label}`} className="sr-only" />
          </label>}
      </div>
    </div>)}</div>
    <p className="text-xs font-normal text-slate-500">{t.documentRetentionNotice}</p>
    <dialog ref={dialog} onClose={() => setPreview(null)} onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }} aria-label={preview?.label} className="m-auto max-h-[90vh] w-[min(92vw,900px)] overflow-visible rounded-2xl bg-white p-4 shadow-xl backdrop:bg-black/70 sm:p-6">
      {preview && <><button type="button" autoFocus onClick={() => dialog.current?.close()} aria-label={accountText.profileDocumentClose} className="absolute right-2 top-2 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#123c50] shadow-md hover:bg-[#edf6f8]"><FontAwesomeIcon icon={faXmark} aria-hidden="true" /></button><Image src={preview.url} alt={preview.label} width={1400} height={900} unoptimized className="mx-auto max-h-[80vh] w-auto max-w-full object-contain" /></>}
    </dialog>
  </div>;
}
