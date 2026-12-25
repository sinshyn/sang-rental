"use client";

import { useEffect, useId, useState } from "react";
import Image from "next/image";
import messages from "@/messages/booking.json";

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

export function BookingDocumentFields({ files, onChange }: { files: BookingDocumentFiles; onChange: (files: BookingDocumentFiles) => void }) {
  const id = useId();
  const t = messages.vi;
  const identityPreview = useFilePreview(files.identity);
  const licensePreview = useFilePreview(files.license);
  const fields: { kind: DocumentKind; label: string }[] = [
    { kind: "identity", label: t.identityDocument },
    { kind: "license", label: t.drivingLicense },
  ];
  return <div className="space-y-3.5 border-t border-slate-100 pt-4"><div><p className="text-xs font-bold uppercase tracking-wider text-slate-600">{t.documentsTitle}</p><p className="mt-0.5 text-xs text-slate-400">{t.documentsHelp}</p></div><div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
    {fields.map(({ kind, label }) => <fieldset key={kind} className="min-w-0 space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
      <legend className="sr-only">{label}</legend>
      <div className="flex items-center justify-between"><span className="text-sm font-bold text-slate-800">{label}</span><span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">{files[kind] ? t.documentSelected : t.documentSample}</span></div>
      <div className="flex aspect-[16/10] items-center justify-center overflow-hidden rounded-xl border border-slate-200/80 bg-slate-50 p-2">
        <Image src={kind === "identity" ? identityPreview ?? "/images/identity-card-placeholder.jpg" : licensePreview ?? "/images/driving-license-placeholder.jpg"} alt={files[kind] ? (kind === "identity" ? t.identityPreview : t.licensePreview) : (kind === "identity" ? t.identityExample : t.licenseExample)} width={1016} height={661} unoptimized className="h-full w-full rounded-lg object-contain" />
      </div>
      <div className="flex items-center justify-between gap-2"><span className="min-w-0 truncate text-xs text-slate-500">{files[kind]?.name ?? (kind === "identity" ? t.identityExample : t.licenseExample)}</span><div className="flex shrink-0 items-center gap-2">{files[kind] && <button type="button" className="px-2 py-1 text-xs text-slate-500 hover:text-rose-600" onClick={() => onChange({ ...files, [kind]: null })}>{t.documentRemove}</button>}<input key={files[kind]?.name ?? "empty"} id={`${id}-${kind}-file`} type="file" accept="image/jpeg,image/png,image/webp" onChange={event => onChange({ ...files, [kind]: event.currentTarget.files?.[0] ?? null })} className="peer sr-only" /><label htmlFor={`${id}-${kind}-file`} className="cursor-pointer rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 peer-focus-visible:outline peer-focus-visible:outline-2">{t.documentChooseImage}</label></div></div>
    </fieldset>)}
    </div><p className="text-xs font-normal text-slate-500">{t.documentRetentionNotice}</p>
  </div>;
}
