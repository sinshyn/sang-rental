"use client";

import { useEffect, useState } from "react";
import messages from "@/messages/customer-auth.json";
import { customerMutation } from "@/components/customer/customer-auth-form";

const text = messages.vi;
export function ConfirmEmail() {
  const [request, setRequest] = useState<{ userId: string; token: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));
    const userId = params.get("userId"), token = params.get("token");
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      window.history.replaceState(null, "", window.location.pathname);
      if (userId && token) setRequest({ userId, token }); else setMessage(text.confirmFailed);
    });
    return () => { active = false; };
  }, []);
  async function confirm() {
    if (!request || busy) return;
    setBusy(true);
    try {
      const response = await customerMutation("confirm", request);
      setMessage(response.ok ? text.confirmed : text.confirmFailed);
      setRequest(null);
    } catch { setMessage(text.confirmFailed); }
    finally { setBusy(false); }
  }
  return <section className="mx-auto max-w-lg px-4 py-12"><h1 className="text-3xl font-bold text-[#123c50]">{text.confirmTitle}</h1>
    {message && <p role="status" className="mt-5">{message}</p>}
    {request && <button type="button" onClick={() => void confirm()} disabled={busy} className="mt-6 rounded-xl bg-[#087ea4] px-6 py-3 font-bold text-white disabled:opacity-60">{busy ? text.busy : text.confirm}</button>}
  </section>;
}
