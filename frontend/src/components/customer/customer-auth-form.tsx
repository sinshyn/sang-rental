"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { GoogleSignIn } from "./google-sign-in";
import messages from "@/messages/customer-auth.json";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowRight, faCircleUser, faEnvelope, faEye, faEyeSlash, faHeadset, faLock, faShieldHalved } from "@fortawesome/free-solid-svg-icons";

const text = messages.vi;
const input = "block h-11 w-full rounded-full border border-[#bfc8cd] bg-white pl-10 pr-11 text-sm font-normal text-[#181c1e] outline-none focus:border-[#005267] focus:ring-1 focus:ring-[#005267]";

export async function customerMutation(path: string, body: object): Promise<Response> {
  const csrf = await fetch("/api/customer/csrf", { cache: "no-store", credentials: "same-origin" });
  if (!csrf.ok) throw new Error("csrf unavailable");
  const data: { requestToken: string } = await csrf.json();
  return fetch(`/api/customer/auth/${path}`, { method: "POST", credentials: "same-origin", cache: "no-store",
    headers: { "Content-Type": "application/json", "X-CSRF-TOKEN": data.requestToken }, body: JSON.stringify(body) });
}

export function CustomerAuthForm({ identityEnabled, googleClientId }: { identityEnabled: boolean; googleClientId: string }) {
  const [register, setRegister] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [username, setUsername] = useState<string | null>(null);
  const googleSignedIn = useCallback(() => { window.location.reload(); }, []);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  function validateField(field: string, value: string): string {
    if (!value.trim()) return text.fieldRequired;
    if (field === "username" && register && !/^[a-z0-9]+$/.test(value)) return text.usernameInvalid;
    if (field === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) return text.emailInvalid;
    if (field === "password" && register) {
      if (value.length < 8) return text.passwordTooShort;
      if (!/[A-Z]/.test(value) || !/[a-z]/.test(value) || !/[0-9]/.test(value) || !/[^a-zA-Z0-9]/.test(value)) return text.passwordInvalid;
    }
    return "";
  }
  function validateInput(field: string, value: string) {
    setErrors(previous => ({ ...previous, [field]: validateField(field, value) }));
  }
  useEffect(() => {
    if (!identityEnabled) return;
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api/customer/auth/session", { cache: "no-store", credentials: "same-origin", signal: controller.signal });
        if (response.ok) { const session: { username: string } = await response.json(); setUsername(session.username); }
      } catch { /* Leave the signed-out form available if the session cannot be loaded. */ }
    }
    void load();
    return () => controller.abort();
  }, [identityEnabled]);
  async function logout() {
    if (busy) return;
    setBusy(true); setMessage("");
    try {
      const response = await customerMutation("logout", {});
      if (response.ok) { setUsername(null); setMessage(text.loggedOut); }
      else setMessage(text.failed);
    } catch { setMessage(text.failed); }
    finally { setBusy(false); }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy || !identityEnabled) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const username = String(data.get("username") ?? "").replace(/[A-Z]/g, character => character.toLowerCase());
    const password = String(data.get("password") ?? "");
    const email = String(data.get("email") ?? "").trim();
    const fields = register ? { username, email, password } : { username, password };
    const nextErrors = Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, validateField(key, value)]));
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;
    setBusy(true); setMessage("");
    try {
      const response = await customerMutation(register ? "register" : "login", register ? { username, password, email } : { username, password });
      setMessage(response.ok ? register ? text.registered : text.loggedIn : register && response.status === 409 ? text.googleEmailDuplicate : register ? text.failed : text.loginFailed);
      if (response.ok) {
        form.reset();
        if (register) setRegister(false);
        else setUsername(username);
      }
    } catch { setMessage(register ? text.failed : text.loginFailed); }
    finally { setBusy(false); }
  }
  return <section className="flex min-h-[650px] items-center justify-center bg-[#f1f4f6] px-6 py-16"><div className="w-full max-w-md space-y-4"><div className="flex flex-col gap-6 rounded-3xl border border-[#bfc8cd] bg-white p-6 shadow-sm sm:p-8">
    {username ? <div className="space-y-4"><h1 className="text-center text-2xl font-bold text-[#181c1e]">{text.title}</h1><p>{text.username}: <strong>{username}</strong></p>{message && <p role="status" className="text-sm">{message}</p>}<Link href="/tai-khoan/don-dat-xe" className="block rounded-full bg-[#005267] px-6 py-3 text-center text-sm font-semibold text-white">{text.history}</Link><button type="button" onClick={() => void logout()} disabled={busy} className="w-full rounded-full border border-[#bfc8cd] px-6 py-3 text-sm font-semibold text-[#005267] disabled:opacity-60">{busy ? text.busy : text.logout}</button></div> : <>
    <div className="grid grid-cols-2 rounded-full border border-[#bfc8cd] bg-[#eceef0] p-1" role="group" aria-label={text.accountMode}>{([false, true] as const).map(value => <button key={String(value)} type="button" onClick={() => { setRegister(value); setMessage(""); setShowPassword(false); setErrors({}); }} aria-pressed={register === value} className={`rounded-full py-2 text-sm font-semibold ${register === value ? "bg-[#005267] text-white" : "text-[#3f484c]"}`}>{value ? text.registerTab : text.login}</button>)}</div>
    <form noValidate onSubmit={submit} className="flex flex-col gap-4" aria-busy={busy}><div className="text-center"><h1 className="text-2xl font-bold text-[#181c1e]">{register ? text.registerHeading : text.loginHeading}</h1><p className="mt-1 text-sm text-[#3f484c]">{register ? text.registerIntro : text.loginIntro}</p></div>
      <label className="space-y-1 text-sm font-semibold text-[#181c1e]"><span>{text.username}</span><span className="relative block"><FontAwesomeIcon icon={faCircleUser} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#3f484c]" aria-hidden="true" /><input className={input} name="username" onBlur={event => validateInput("username", event.target.value)} onChange={event => { event.target.value = event.target.value.replace(/[A-Z]/g, character => character.toLowerCase()); if (errors.username) validateInput("username", event.target.value); }} aria-invalid={!!errors.username} aria-describedby={errors.username ? "username-error" : undefined} placeholder={text.usernamePlaceholder} autoComplete="username" autoCapitalize="none" required maxLength={256} /></span>{errors.username && <span id="username-error" role="alert" className="block text-xs font-normal text-red-700">{errors.username}</span>}</label>
      {register && <label className="space-y-1 text-sm font-semibold text-[#181c1e]"><span>{text.email}</span><span className="relative block"><FontAwesomeIcon icon={faEnvelope} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#3f484c]" aria-hidden="true" /><input className={input} name="email" onBlur={event => validateInput("email", event.target.value)} onChange={event => { if (errors.email) validateInput("email", event.target.value); }} aria-invalid={!!errors.email} aria-describedby={errors.email ? "email-error" : undefined} type="email" placeholder={text.emailPlaceholder} autoComplete="email" required maxLength={254} /></span>{errors.email && <span id="email-error" role="alert" className="block text-xs font-normal text-red-700">{errors.email}</span>}</label>}
      <label className="space-y-1 text-sm font-semibold text-[#181c1e]"><span>{text.password}</span><span className="relative block"><FontAwesomeIcon icon={faLock} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#3f484c]" aria-hidden="true" /><input className={input} name="password" onBlur={event => validateInput("password", event.target.value)} onChange={event => { if (errors.password) validateInput("password", event.target.value); }} aria-invalid={!!errors.password} aria-describedby={errors.password ? "password-error" : undefined} type={showPassword ? "text" : "password"} placeholder={text.passwordPlaceholder} autoComplete={register ? "new-password" : "current-password"} required maxLength={256} minLength={register ? 8 : undefined} /><button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? text.hidePassword : text.showPassword} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#3f484c]"><FontAwesomeIcon icon={showPassword ? faEyeSlash : faEye} aria-hidden="true" /></button></span>{errors.password ? <span id="password-error" role="alert" className="block text-xs font-normal text-red-700">{errors.password}</span> : register && <span className="block text-xs font-normal text-[#3f484c]">{text.passwordHelp}</span>}</label>
      {!identityEnabled && <p role="status" className="rounded-xl border border-[#bfc8cd] bg-[#f1f4f6] p-3 text-sm text-[#3f484c]">{text.identityUnavailable}</p>}
      {message && <p role="status" className="rounded-xl border border-[#bfc8cd] bg-[#f1f4f6] p-3 text-sm text-[#3f484c]">{message}</p>}
      <button disabled={busy || !identityEnabled} className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#005267] text-sm font-semibold text-white hover:bg-[#0a6c86] disabled:opacity-60">{busy ? text.busy : register ? text.registerTab : text.login}<FontAwesomeIcon icon={faArrowRight} aria-hidden="true" /></button>
    </form>{identityEnabled && <GoogleSignIn clientId={googleClientId} onSignedIn={googleSignedIn} />}</>}</div><div className="flex flex-wrap items-center justify-between gap-3 px-1 text-xs text-[#3f484c]"><span><FontAwesomeIcon icon={faShieldHalved} className="mr-2 text-[#005267]" aria-hidden="true" />{text.support}</span>{identityEnabled && <Link href="/tai-khoan/don-dat-xe" className="font-semibold text-[#005267]"><FontAwesomeIcon icon={faHeadset} className="mr-1" aria-hidden="true" />{text.ordersLink}</Link>}</div></div></section>;
}
