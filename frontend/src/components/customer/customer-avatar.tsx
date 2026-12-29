"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import Image from "next/image";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPen, faUser } from "@fortawesome/free-solid-svg-icons";
import { NotificationService } from "@/lib/notification-service";
import messages from "@/messages/customer-auth.json";

const text = messages.vi;
type Document = { kind: string; version: string };

export function CustomerAvatar() {
  const [version, setVersion] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  async function load(signal?: AbortSignal) {
    const response = await fetch("/api/customer/documents", { cache: "no-store", signal });
    if (!response.ok) throw new Error();
    const docs: Document[] = await response.json();
    setVersion(docs.find(item => item.kind === "avatar")?.version ?? null);
    setReady(true); setFailed(false);
  }
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/customer/documents", { cache: "no-store", signal: controller.signal })
      .then(response => { if (!response.ok) throw new Error(); return response.json() as Promise<Document[]>; })
      .then(docs => { if (!controller.signal.aborted) { setVersion(docs.find(item => item.kind === "avatar")?.version ?? null); setReady(true); setFailed(false); } })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, []);
  async function change(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; event.target.value = "";
    if (!file || !ready || lock.current) return;
    lock.current = true; setBusy(true);
    try {
      const csrf = await fetch("/api/customer/csrf-authenticated", { cache: "no-store" });
      if (!csrf.ok) throw new Error();
      const { requestToken }: { requestToken: string } = await csrf.json();
      const body = new FormData(); body.append("file", file);
      const response = await fetch("/api/customer/documents/avatar", { method: "POST", headers: { "X-CSRF-TOKEN": requestToken, "If-Match": version ?? "none" }, body });
      if (!response.ok) throw new Error();
      await load();
      await NotificationService.success("ready");
    } catch {
      await load().catch(() => { setReady(false); setFailed(true); });
      await NotificationService.error("error");
    } finally { lock.current = false; setBusy(false); }
  }
  return <div>
    <div className="relative mx-auto h-[150px] w-[150px]">
      <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-full border-4 border-white bg-[#e1f2f4] text-4xl text-[#087e8b] shadow-md">{version ? <Image key={version} src={`/api/customer/documents/avatar?v=${version}`} alt={text.avatarImage} fill unoptimized sizes="150px" className="object-cover" /> : <FontAwesomeIcon icon={faUser} aria-hidden="true" />}</div>
      <label title={text.avatarChange} className="absolute -bottom-1 -right-1 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-[#0054ba] text-white shadow-md hover:bg-[#003d90] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60"><FontAwesomeIcon icon={faPen} aria-hidden="true" className="text-sm" /><input type="file" accept="image/jpeg,image/png,image/webp" aria-label={text.avatarChange} disabled={!ready || busy} onChange={event => void change(event)} className="sr-only" /></label>
    </div>
    {busy && <p role="status" className="mt-2 text-xs text-[#405c68]">{text.avatarSaving}</p>}
    {failed && <div className="mt-2 text-xs text-red-700"><p role="alert">{text.avatarLoadError}</p><button type="button" onClick={() => void load().catch(() => setFailed(true))} className="mt-1 underline">{text.profileReload}</button></div>}
  </div>;
}
