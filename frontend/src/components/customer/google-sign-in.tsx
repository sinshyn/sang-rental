"use client";

import { useEffect, useRef, useState } from "react";
import Script from "next/script";
import text from "@/messages/customer-auth.json";

type GoogleApi = { accounts: { id: { initialize(options: { client_id: string; nonce: string; callback: (response: { credential: string }) => void }): void; renderButton(element: HTMLElement, options: Record<string, unknown>): void } } };
declare global { interface Window { google?: GoogleApi } }

export function GoogleSignIn({ clientId, onSignedIn }: { clientId: string; onSignedIn: () => void }) {
  const button = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [credential, setCredential] = useState("");
  const [csrf, setCsrf] = useState("");
  const [username, setUsername] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const labels = text.vi;

  useEffect(() => {
    if (!loaded || !clientId || !button.current || !window.google) return;
    let cancelled = false;
    async function initialize() {
      try {
        const response = await fetch("/api/customer/csrf", { cache: "no-store", credentials: "same-origin" });
        if (!response.ok) throw new Error();
        const { requestToken } = await response.json() as { requestToken: string };
        const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(requestToken));
        const nonce = btoa(String.fromCharCode(...new Uint8Array(hash))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
        if (cancelled || !window.google || !button.current) return;
        setCsrf(requestToken);
        window.google.accounts.id.initialize({ client_id: clientId, nonce, callback: value => setCredential(value.credential) });
        button.current.replaceChildren();
        window.google.accounts.id.renderButton(button.current, { type: "standard", theme: "outline", shape: "pill", size: "large", text: "signin_with" });
      } catch { if (!cancelled) setError(labels.googleUnavailable); }
    }
    void initialize();
    return () => { cancelled = true; };
  }, [loaded, clientId, labels.googleUnavailable]);

  useEffect(() => {
    if (!credential || !csrf) return;
    let cancelled = false;
    async function check() {
      try {
        const response = await fetch("/api/customer/auth/google", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json", "X-CSRF-TOKEN": csrf }, body: JSON.stringify({ credential }) });
        const result = await response.json() as { code: string };
        if (cancelled) return;
        if (result.code === "signed_in") onSignedIn();
        else if (result.code === "username_required") dialog.current?.showModal();
        else { setError(result.code === "email_duplicate" ? labels.googleEmailDuplicate : labels.googleFailed); setCredential(""); }
      } catch { if (!cancelled) { setError(labels.googleFailed); setCredential(""); } }
    }
    void check();
    return () => { cancelled = true; };
  }, [credential, csrf, onSignedIn, labels.googleEmailDuplicate, labels.googleFailed]);

  async function complete(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    const normalizedUsername = username.trim();
    if (!/^[a-z0-9]{1,256}$/.test(normalizedUsername)) { setError(labels.usernameInvalid); return; }
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/customer/auth/google", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json", "X-CSRF-TOKEN": csrf }, body: JSON.stringify({ credential, username: normalizedUsername }) });
      const result = await response.json() as { code: string };
      if (result.code === "signed_in") { dialog.current?.close(); onSignedIn(); }
      else setError(result.code === "username_invalid" ? labels.usernameInvalid : result.code === "username_duplicate" ? labels.googleUsernameDuplicate : result.code === "email_duplicate" ? labels.googleEmailDuplicate : labels.googleFailed);
    } catch { setError(labels.googleFailed); }
    finally { setBusy(false); }
  }

  if (!clientId) return null;
  return <div className="space-y-4">
    <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" onReady={() => setLoaded(true)} onError={() => setError(labels.googleUnavailable)} />
    <div className="flex items-center gap-3 text-xs text-[#66757d]"><span className="h-px flex-1 bg-[#d6e0e4]" />{labels.googleDivider}<span className="h-px flex-1 bg-[#d6e0e4]" /></div>
    <div className="py-1.5"><div ref={button} className="flex justify-center min-[391px]:scale-125" /></div>
    {error && !credential && <p role="alert" className="text-sm text-red-700">{error}</p>}
    <dialog ref={dialog} onClose={() => { setCredential(""); setError(""); }} aria-labelledby="google-title" className="m-auto w-[min(90vw,420px)] rounded-3xl p-6 shadow-xl backdrop:bg-black/50">
      <form onSubmit={complete} className="space-y-4"><h2 id="google-title" className="text-center text-xl font-bold">{labels.googleTitle}</h2><p className="text-center text-sm">{labels.googleIntro}</p>
        <label className="block space-y-1 text-sm"><span>{labels.username}</span><input autoFocus value={username} onBlur={() => setUsername(current => current.trim())} onChange={event => setUsername(event.target.value.replace(/[A-Z]/g, character => character.toLowerCase()))} autoCapitalize="none" maxLength={256} className="block w-full rounded-xl border border-[#bfc8cd] p-3" /></label>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <div className="flex gap-3"><button type="button" onClick={() => dialog.current?.close()} className="flex-1 rounded-full border p-3">{labels.googleCancel}</button><button disabled={busy} className="flex-1 rounded-full bg-[#005267] p-3 text-white disabled:opacity-60">{busy ? labels.busy : labels.googleContinue}</button></div>
      </form>
    </dialog>
  </div>;
}
