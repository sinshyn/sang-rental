"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { customerMutation } from "./customer-auth-form";
import messages from "@/messages/customer-auth.json";
import "./customer-auth-fields.css";

const t = messages.vi;
type ResetLink = { userId: string; token: string };
export function ResetPasswordForm() {
  const [link, setLink] = useState<ResetLink | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState({ password: "", confirm: "" });

  useEffect(() => {
    const fragment = new URLSearchParams(window.location.hash.slice(1));
    const userId = fragment.get("user") ?? "";
    const token = fragment.get("token") ?? "";
    window.history.replaceState(null, "", window.location.pathname);
    const valid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)
      && /^[A-Za-z0-9_-]{1,8192}$/.test(token);
    void Promise.resolve().then(() => { if (valid) setLink({ userId, token }); setReady(true); });
  }, []);

  function validatePassword(value: string) {
    return value.length < 8 ? t.passwordTooShort
      : !/[A-Z]/.test(value) || !/[a-z]/.test(value) || !/[0-9]/.test(value) || !/[^a-zA-Z0-9]/.test(value) ? t.passwordInvalid : "";
  }
  function validateResetField(input: HTMLInputElement) {
    const form = input.form;
    if (!form) return;
    const data = new FormData(form);
    const password = String(data.get("password") ?? "");
    const confirm = String(data.get("confirm") ?? "");
    setErrors(current => ({ ...current, [input.name]: input.name === "password" ? validatePassword(password) : password !== confirm ? t.passwordMismatch : "" }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!link || busy) return;
    const data = new FormData(event.currentTarget);
    const password = String(data.get("password") ?? "");
    const confirm = String(data.get("confirm") ?? "");
    const passwordError = validatePassword(password);
    const confirmError = password !== confirm ? t.passwordMismatch : "";
    setErrors({ password: passwordError, confirm: confirmError });
    if (passwordError || confirmError) return;
    setBusy(true); setMessage("");
    try {
      const response = await customerMutation("reset-password", { ...link, password });
      if (response.ok) { setDone(true); setLink(null); }
      else setMessage(response.status === 400 ? t.resetInvalid : t.resetRequestFailed);
    } catch { setMessage(t.resetRequestFailed); }
    finally { setBusy(false); }
  }

  return <section className="flex min-h-[650px] items-center justify-center bg-[#f1f4f6] px-6 py-16"><div className="w-full max-w-md rounded-3xl border border-[#bfc8cd] bg-white p-6 shadow-sm sm:p-8">
    <h1 className="!text-2xl text-center font-bold text-[#123c50]">{t.resetTitle}</h1>
    {done ? <p role="status" className="mt-5 text-sm text-[#005267]">{t.resetSuccess}</p> : ready && !link ? <p role="alert" className="mt-5 text-sm text-red-700">{t.resetInvalid}</p> : link && <form noValidate onSubmit={submit} className="mt-6 flex flex-col gap-4" aria-busy={busy}>
      <label className="block"><span className="customer-auth-field"><input className="customer-auth-input" type="password" name="password" onBlur={event => validateResetField(event.currentTarget)} onChange={() => setErrors(current => ({ ...current, password: "" }))} placeholder=" " autoComplete="new-password" maxLength={256} required aria-invalid={!!errors.password} aria-describedby={errors.password ? "new-password-error" : "password-help"} /><span className="customer-auth-label">{t.newPassword}</span></span><span id={errors.password ? "new-password-error" : "password-help"} className={errors.password ? "block text-xs text-red-700" : "block text-xs text-[#3f484c]"}>{errors.password || t.passwordHelp}</span></label>
      <label className="block"><span className="customer-auth-field"><input className="customer-auth-input" type="password" name="confirm" onBlur={event => validateResetField(event.currentTarget)} onChange={() => setErrors(current => ({ ...current, confirm: "" }))} placeholder=" " autoComplete="new-password" maxLength={256} required aria-invalid={!!errors.confirm} aria-describedby={errors.confirm ? "confirm-password-error" : undefined} /><span className="customer-auth-label">{t.confirmPassword}</span></span>{errors.confirm && <span id="confirm-password-error" role="alert" className="block text-xs text-red-700">{errors.confirm}</span>}</label>
      {message && <p role="alert" className="text-sm text-red-700">{message}</p>}
      <button disabled={busy} className="min-h-12 rounded-full bg-[#005267] px-4 font-semibold text-white disabled:opacity-60">{busy ? t.busy : t.resetSubmit}</button>
    </form>}
    <Link href="/tai-khoan" className="mt-5 block text-center text-sm font-semibold text-[#005267] hover:underline">{t.backToLogin}</Link>
  </div></section>;
}
