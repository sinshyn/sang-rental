"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";
import Image from "next/image";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faAsterisk, faIdCard, faPlus, faTrashCan, faXmark } from "@fortawesome/free-solid-svg-icons";
import { NotificationService } from "@/lib/notification-service";
import messages from "@/messages/customer-auth.json";

const text = messages.vi;
type Kind = "identity" | "license";
type Document = { kind: Kind; version: string };

export function CustomerDocuments() {
  const [documents, setDocuments] = useState<Document[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [preview, setPreview] = useState<{ kind: Kind; label: string; version: string } | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (preview && element && !element.open) element.showModal();
    else if (!preview && element?.open) element.close();
  }, [preview]);
  const load = useCallback(async () => {
    const response = await fetch("/api/customer/documents", { cache: "no-store" });
    if (!response.ok) throw new Error();
    const items: Document[] = await response.json(); setDocuments(items); setFailed(false);
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/customer/documents", { cache: "no-store", signal: controller.signal })
      .then(response => { if (!response.ok) throw new Error(); return response.json(); })
      .then((items: Document[]) => setDocuments(items))
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, []);
  async function mutate(kind: Kind, file?: File) {
    if (busy || !documents) return;
    const existing = documents.find(item => item.kind === kind);
    if (!file && (!existing || !await NotificationService.confirm({ message: "confirm" }))) return;
    setBusy(true);
    try {
      const csrf = await fetch("/api/customer/csrf-authenticated", { cache: "no-store" });
      if (!csrf.ok) throw new Error();
      const { requestToken }: { requestToken: string } = await csrf.json();
      const body = file ? new FormData() : undefined;
      if (file) body?.append("file", file);
      const response = await fetch(`/api/customer/documents/${kind}`, { method: file ? "POST" : "DELETE", headers: { "X-CSRF-TOKEN": requestToken, "If-Match": existing?.version ?? "none" }, body });
      if (!response.ok) throw new Error();
      await load();
      await NotificationService.success("ready");
    } catch { await load().catch(() => setFailed(true)); await NotificationService.error("error"); }
    finally { setBusy(false); }
  }
  function choose(kind: Kind, event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; event.target.value = "";
    if (file) void mutate(kind, file);
  }
  return <section className="rounded-[24px] border border-[#dfebef] bg-white p-5 shadow-sm sm:p-7">
    <div className="flex items-center gap-3"><span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e4f5f7] text-[#087e8b]"><FontAwesomeIcon icon={faIdCard} className="text-xl" aria-hidden="true" /></span><h2 className="text-lg font-extrabold text-[#123c50]">{text.profileDocumentsTitle}</h2></div>
    {failed && <div className="mt-4"><p role="status" className="text-sm text-red-700">{text.profileDocumentLoadError}</p><button type="button" onClick={() => { void load().catch(() => setFailed(true)); }} className="mt-2 underline">{text.profileReload}</button></div>}
    {!documents && !failed && <p role="status" className="mt-4 text-sm">{text.profileLoading}</p>}
    <div className="mt-6 grid gap-5 sm:grid-cols-2">{([ ["identity", text.profileIdentityFront], ["license", text.profileDrivingLicense] ] as const).map(([kind, label]) => {
      const existing = documents?.find(item => item.kind === kind);
      return <div key={kind}><p className="text-sm customer-field-label text-[#00399b]">{label} <FontAwesomeIcon icon={faAsterisk} aria-hidden="true" className="text-[0.6em] text-red-600" /></p>
        <div className="group relative mt-3 aspect-[1.586/1] w-full overflow-hidden rounded-2xl border border-[#cfe0e6] bg-white">
          {existing ? <><button type="button" onClick={() => setPreview({ kind, label, version: existing.version })} aria-label={`${text.profileDocumentView}: ${label}`} className="relative h-full w-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#087ea4]"><Image key={existing.version} src={`/api/customer/documents/${kind}?v=${existing.version}`} alt={label} fill unoptimized sizes="(min-width: 640px) 350px, 100vw" className="object-contain" /></button>
            <button type="button" disabled={busy} onClick={() => { void mutate(kind); }} aria-label={`${text.profileDocumentDelete}: ${label}`} className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center text-[#a43d38] transition-opacity focus-visible:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#a43d38] disabled:opacity-50 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 [@media(hover:none)]:opacity-100"><FontAwesomeIcon icon={faTrashCan} aria-hidden="true" /></button></> :
            <label className="relative flex h-full w-full cursor-pointer items-center justify-center has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-[-4px] has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50">
              <Image src={kind === "identity" ? "/images/identity-card-placeholder.jpg" : "/images/driving-license-placeholder.jpg"} alt="" fill unoptimized sizes="(min-width: 640px) 350px, 100vw" className="object-contain" />
              <span className="relative flex h-12 w-12 items-center justify-center rounded-full bg-white/95 text-[#087ea4] shadow-md transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 [@media(hover:none)]:opacity-100"><FontAwesomeIcon icon={faPlus} className="text-2xl" aria-hidden="true" /></span>
              <input type="file" accept="image/jpeg,image/png,image/webp" disabled={!documents || busy} onChange={event => choose(kind, event)} aria-label={`${text.profileChooseImage}: ${label}`} className="sr-only" />
            </label>}
        </div>
      </div>;
    })}</div>
    <dialog ref={dialog} onClose={() => setPreview(null)} onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }} aria-label={preview?.label} className="m-auto max-h-[90vh] w-[min(92vw,900px)] overflow-visible rounded-2xl bg-white p-4 shadow-xl backdrop:bg-black/70 sm:p-6">
      {preview && <><button type="button" autoFocus onClick={() => dialog.current?.close()} aria-label={text.profileDocumentClose} className="absolute right-2 top-2 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#123c50] shadow-md hover:bg-[#edf6f8]"><FontAwesomeIcon icon={faXmark} aria-hidden="true" /></button><Image src={`/api/customer/documents/${preview.kind}?v=${preview.version}`} alt={preview.label} width={1400} height={900} unoptimized className="mx-auto max-h-[80vh] w-auto max-w-full object-contain" /></>}
    </dialog>
  </section>;
}
