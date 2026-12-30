"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { GoogleSignIn } from "./google-sign-in";
import { CustomerProfile } from "./customer-profile";
import messages from "@/messages/customer-auth.json";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowRight, faCircleUser, faEnvelope, faEye, faEyeSlash, faHeadset, faPhone, faShieldHalved } from "@fortawesome/free-solid-svg-icons";
import { BrandMark } from "@/components/layout/brand-mark";
import "./customer-auth-fields.css";

const text = messages.vi;
const input = "customer-auth-input";

export async function customerMutation(path: string, body: object): Promise<Response> {
  const csrf = await fetch(path === "logout" ? "/api/customer/csrf-authenticated" : "/api/customer/csrf", { cache: "no-store", credentials: "same-origin" });
  if (!csrf.ok) throw new Error("csrf unavailable");
  const data: { requestToken: string } = await csrf.json();
  return fetch(`/api/customer/auth/${path}`, { method: "POST", credentials: "same-origin", cache: "no-store",
    headers: { "Content-Type": "application/json", "X-CSRF-TOKEN": data.requestToken }, body: JSON.stringify(body) });
}

export function CustomerAuthForm({ identityEnabled, googleClientId, logoUrl }: { identityEnabled: boolean; googleClientId: string; logoUrl: string }) {
  const [register, setRegister] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [identifierError, setIdentifierError] = useState(false);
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
    if (field === "phone" && (!/^\+?[0-9 ()-]{8,25}$/.test(value.trim()) || (value.match(/[0-9]/g)?.length ?? 0) < 8 || (value.match(/[0-9]/g)?.length ?? 0) > 15)) return text.phoneInvalid;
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
      if (response.ok) { setUsername(null); setMessage(text.loggedOut); window.dispatchEvent(new Event("customer-session-changed")); }
      else setMessage(text.failed);
    } catch { setMessage(text.failed); }
    finally { setBusy(false); }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy || !identityEnabled) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const username = String(data.get("username") ?? "").trim().replace(/[A-Z]/g, character => character.toLowerCase());
    const password = String(data.get("password") ?? "");
    const email = String(data.get("email") ?? "").trim();
    const phone = String(data.get("phone") ?? "").trim();
    const fields = register ? { username, email, phone, password } : { username, password };
    const nextErrors = Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, validateField(key, value)]));
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;
    setBusy(true); setMessage("");
    try {
      const response = await customerMutation(register ? "register" : "login", register ? { username, password, email, phone } : { username, password });
      const conflict = register && response.status === 409 ? await response.json().catch(() => null) as { code?: string } | null : null;
      if (conflict?.code === "phone_duplicate") setErrors(previous => ({ ...previous, phone: text.phoneDuplicate }));
      setMessage(response.ok ? register ? text.registered : text.loggedIn : conflict?.code === "phone_duplicate" ? "" : conflict?.code === "email_duplicate" ? text.googleEmailDuplicate : register ? text.failed : text.loginFailed);
      if (response.ok) {
        form.reset();
        if (register) setRegister(false);
        else { setUsername(username); window.dispatchEvent(new Event("customer-session-changed")); }
      }
    } catch { setMessage(register ? text.failed : text.loginFailed); }
    finally { setBusy(false); }
  }
  async function requestPasswordReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !identityEnabled) return;
    const identifier = String(new FormData(event.currentTarget).get("identifier") ?? "").trim();
    if (!identifier) { setIdentifierError(true); return; }
    setIdentifierError(false); setBusy(true); setMessage("");
    try {
      const response = await customerMutation("forgot-password", { identifier });
      setMessage(response.ok ? text.resetRequested : text.resetRequestFailed);
    } catch { setMessage(text.resetRequestFailed); }
    finally { setBusy(false); }
  }
  if (username) return <CustomerProfile username={username} busy={busy} message={message} onLogout={() => void logout()} />;
  return <section className="flex min-h-[650px] items-center justify-center bg-[var(--customer-page-background)] px-6 py-16"><div className="w-full max-w-md space-y-4"><div className="flex flex-col gap-6 rounded-3xl border border-[#bfc8cd] bg-white p-3 shadow-sm sm:p-3">
    <div className="grid grid-cols-2 rounded-full border border-[#bfc8cd] bg-[#eceef0] p-1" role="group" aria-label={text.accountMode}>{([false, true] as const).map(value => <button key={String(value)} type="button" onClick={() => { setRegister(value); setForgot(false); setMessage(""); setShowPassword(false); setErrors({}); }} aria-pressed={!forgot && register === value} className={`rounded-full py-2 text-sm font-semibold ${!forgot && register === value ? "bg-[#005267] text-white" : "text-[#3f484c]"}`}>{value ? text.registerTab : text.login}</button>)}</div>
    <Link href="/" aria-label="SangRental" className="mx-auto inline-flex rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#005267] [&>span]:!h-24 [&>span]:!w-24"><BrandMark logoUrl={logoUrl} /></Link>
    {forgot ? <form noValidate onSubmit={requestPasswordReset} className="flex flex-col gap-4" aria-busy={busy}>
      <h1 className="!text-xl font-bold text-center text-[#123c50]">{text.forgotTitle}</h1><p className="text-sm text-[#3f484c]">{text.forgotIntro}</p>
      <label className="block"><span className="customer-auth-field"><input className={input} name="identifier" onBlur={event => { event.currentTarget.value = event.currentTarget.value.trim(); }} placeholder=" " autoComplete="username" maxLength={256} required aria-invalid={identifierError} aria-describedby={identifierError ? "identifier-error" : undefined} onChange={() => setIdentifierError(false)} /><span className="customer-auth-label">{text.identifier}</span></span>{identifierError && <span id="identifier-error" role="alert" className="block text-xs text-red-700">{text.fieldRequired}</span>}</label>
      {message && <p role="status" className="text-sm text-[#3f484c]">{message}</p>}
      <button disabled={busy || !identityEnabled} className="min-h-12 rounded-full bg-[#005267] px-4 font-semibold text-white disabled:opacity-60">{busy ? text.busy : text.resetSend}</button>
      <button type="button" onClick={() => { setForgot(false); setMessage(""); }} className="min-h-11 text-sm font-semibold text-[#005267]">{text.backToLogin}</button>
    </form> : <><form noValidate onSubmit={submit} className="flex flex-col gap-4" aria-busy={busy}><h1 className="sr-only">{register ? text.registerHeading : text.loginHeading}</h1>
      <label className="block"><span className="customer-auth-field"><input className={input} name="username" onBlur={event => { event.target.value = event.target.value.trim(); validateInput("username", event.target.value); }} onChange={event => { event.target.value = event.target.value.replace(/[A-Z]/g, character => character.toLowerCase()); if (errors.username) validateInput("username", event.target.value.trim()); }} aria-invalid={!!errors.username} aria-describedby={errors.username ? "username-error" : undefined} placeholder=" " autoComplete="username" autoCapitalize="none" required maxLength={256} /><span className="customer-auth-label">{text.username}</span><FontAwesomeIcon icon={faCircleUser} className="customer-auth-icon" aria-hidden="true" /></span>{errors.username && <span id="username-error" role="alert" className="block text-xs font-normal text-red-700">{errors.username}</span>}</label>
      {register && <label className="block"><span className="customer-auth-field"><input className={input} name="email" onBlur={event => { event.target.value = event.target.value.trim(); validateInput("email", event.target.value); }} onChange={event => { if (errors.email) validateInput("email", event.target.value); }} aria-invalid={!!errors.email} aria-describedby={errors.email ? "email-error" : undefined} type="email" placeholder=" " autoComplete="email" required maxLength={254} /><span className="customer-auth-label">{text.email}</span><FontAwesomeIcon icon={faEnvelope} className="customer-auth-icon" aria-hidden="true" /></span>{errors.email && <span id="email-error" role="alert" className="block text-xs font-normal text-red-700">{errors.email}</span>}</label>}
      {register && <label className="block"><span className="customer-auth-field"><input className={input} name="phone" onBlur={event => { event.target.value = event.target.value.trim(); validateInput("phone", event.target.value); }} onChange={event => { if (errors.phone) validateInput("phone", event.target.value); }} aria-invalid={!!errors.phone} aria-describedby={errors.phone ? "phone-error" : undefined} type="tel" placeholder=" " autoComplete="tel" required maxLength={25} /><span className="customer-auth-label">{text.profilePhone}</span><FontAwesomeIcon icon={faPhone} className="customer-auth-icon" aria-hidden="true" /></span>{errors.phone && <span id="phone-error" role="alert" className="block text-xs font-normal text-red-700">{errors.phone}</span>}</label>}
      <label className="block"><span className="customer-auth-field"><input className={input} name="password" onBlur={event => validateInput("password", event.target.value)} onChange={event => { if (errors.password) validateInput("password", event.target.value); }} aria-invalid={!!errors.password} aria-describedby={errors.password ? "password-error" : undefined} type={showPassword ? "text" : "password"} placeholder=" " autoComplete={register ? "new-password" : "current-password"} required maxLength={256} minLength={register ? 8 : undefined} /><span className="customer-auth-label">{text.password}</span><button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? text.hidePassword : text.showPassword} className="customer-auth-eye"><FontAwesomeIcon icon={showPassword ? faEyeSlash : faEye} aria-hidden="true" /></button></span>{errors.password ? <span id="password-error" role="alert" className="block text-xs font-normal text-red-700">{errors.password}</span> : register && <span className="block text-xs font-normal text-[#3f484c]">{text.passwordHelp}</span>}</label>
      {!register && <button type="button" onClick={() => { setForgot(true); setMessage(""); }} className="self-end text-sm font-semibold text-[#005267] hover:underline">{text.forgotTitle}</button>}
      {!identityEnabled && <p role="status" className="rounded-xl border border-[#bfc8cd] bg-[#f1f4f6] p-3 text-sm text-[#3f484c]">{text.identityUnavailable}</p>}
      {message && <p role="status" className="rounded-xl border border-[#bfc8cd] bg-[#f1f4f6] p-3 text-sm text-[#3f484c]">{message}</p>}
      <button disabled={busy || !identityEnabled} className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#005267] text-sm font-semibold text-white hover:bg-[#0a6c86] disabled:opacity-60">{busy ? text.busy : register ? text.registerTab : text.login}<FontAwesomeIcon icon={faArrowRight} aria-hidden="true" /></button>
    </form>{identityEnabled && <GoogleSignIn clientId={googleClientId} onSignedIn={googleSignedIn} />}</>}</div><div className="flex flex-wrap items-center justify-between gap-3 px-1 text-xs text-[#3f484c]"><span><FontAwesomeIcon icon={faShieldHalved} className="mr-2 text-[#005267]" aria-hidden="true" />{text.support}</span>{identityEnabled && <Link href="/tai-khoan/don-dat-xe" className="font-semibold text-[#005267]"><FontAwesomeIcon icon={faHeadset} className="mr-1" aria-hidden="true" />{text.ordersLink}</Link>}</div></div></section>;
}
