"use client";

import { useEffect, useState, type FormEvent } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faAddressCard, faAsterisk, faLock } from "@fortawesome/free-solid-svg-icons";
import messages from "@/messages/customer-auth.json";
import { NotificationService } from "@/lib/notification-service";
import { CustomerDocuments } from "./customer-documents";

const text = messages.vi;
type Profile = { fullName: string; address: string; phone: string; identityNumber: string; taxNumber: string; identityIssueDate: string };
type ProfileResponse = { email: string | null; profile: Partial<Profile> | null; version: string; hasPassword: boolean };
export type ProfileSummary = { fullName: string; email: string; phone: string; address: string };
function summary(result: ProfileResponse): ProfileSummary { return { fullName: result.profile?.fullName ?? "", email: result.email ?? "", phone: result.profile?.phone ?? "", address: result.profile?.address ?? "" }; }
const empty: Profile = { fullName: "", address: "", phone: "", identityNumber: "", taxNumber: "", identityIssueDate: "" };
const fields: { key: keyof Profile; label: string; type: string; maxLength?: number; autoComplete?: string }[] = [
  { key: "fullName", label: text.profileFullName, type: "text", maxLength: 200, autoComplete: "name" },
  { key: "address", label: text.profileAddress, type: "text", maxLength: 500, autoComplete: "street-address" },
  { key: "phone", label: text.profilePhone, type: "tel", maxLength: 50, autoComplete: "tel" },
  { key: "identityNumber", label: text.profileIdentityNumber, type: "text", maxLength: 50 },
];

export function CustomerProfileFields({ onSummaryChange }: { onSummaryChange: (value: ProfileSummary | null) => void }) {
  const [profile, setProfile] = useState<Profile>(empty);
  const [email, setEmail] = useState("");
  const [version, setVersion] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [hasPassword, setHasPassword] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [message, setMessage] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [identityError, setIdentityError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);
  useEffect(() => { const controller = new AbortController(); fetch("/api/customer/auth/profile-read", { credentials: "same-origin", cache: "no-store", signal: controller.signal }).then(async response => { if (!response.ok) throw new Error(); const result: ProfileResponse = await response.json(); if (controller.signal.aborted) return; setEmail(result.email ?? ""); setHasPassword(result.hasPassword); setProfile({ ...empty, ...Object.fromEntries(Object.entries(result.profile ?? {}).map(([key, value]) => [key, value ?? ""])) }); setVersion(result.version); setMessage(""); onSummaryChange(summary(result)); }).catch(() => { if (!controller.signal.aborted) { setMessage(text.profileLoadError); onSummaryChange(null); } }); return () => controller.abort(); }, [loadAttempt, onSummaryChange]);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy || !version) return;
    if (profile.identityNumber.trim() && !/^[0-9]{12}$/.test(profile.identityNumber.trim())) { setIdentityError(text.identityInvalid); return; }
    setBusy(true); setMessage(""); setPhoneError(""); setIdentityError("");
    try {
      const csrf = await fetch("/api/customer/csrf-authenticated", { credentials: "same-origin", cache: "no-store" });
      if (!csrf.ok) throw new Error();
      const token: { requestToken: string } = await csrf.json();
      const response = await fetch("/api/customer/auth/profile-save", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json", "X-CSRF-TOKEN": token.requestToken }, body: JSON.stringify({ profile, version }) });
      if (response.status === 409) { const result = await response.json().catch(() => null) as { code?: string } | null; if (result?.code === "phone_duplicate") { setPhoneError(text.phoneDuplicate); return; } setMessage(text.profileConflict); setVersion(null); return; }
      if (response.status === 400) { const result = await response.json().catch(() => null) as { code?: string } | null; if (result?.code === "phone_invalid") { setPhoneError(text.phoneInvalid); return; } if (result?.code === "identity_invalid") { setIdentityError(text.identityInvalid); return; } }
      if (!response.ok) throw new Error();
      const refreshed = await fetch("/api/customer/auth/profile-read", { credentials: "same-origin", cache: "no-store" });
      if (!refreshed.ok) throw new Error();
      const result: ProfileResponse = await refreshed.json(); setVersion(result.version); onSummaryChange(summary(result)); void NotificationService.success("profileSaved").catch(() => {});
    } catch { setMessage(text.profileSaveError); setVersion(null); }
    finally { setBusy(false); }
  }
  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy) return;
    const values = new FormData(event.currentTarget);
    const currentPassword = String(values.get("currentPassword") ?? "");
    const newPassword = String(values.get("newPassword") ?? "");
    if (newPassword !== values.get("confirmPassword")) { setPasswordError(text.passwordMismatch); return; }
    setBusy(true); setPasswordError("");
    try {
      const csrf = await fetch("/api/customer/csrf-authenticated", { credentials: "same-origin", cache: "no-store" });
      if (!csrf.ok) throw new Error();
      const token: { requestToken: string } = await csrf.json();
      const response = await fetch("/api/customer/auth/change-password", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json", "X-CSRF-TOKEN": token.requestToken }, body: JSON.stringify({ currentPassword, newPassword }) });
      if (!response.ok) throw new Error();
      window.location.reload();
    } catch { setPasswordError(text.profilePasswordError); setBusy(false); }
  }
  return <>
    <section className="rounded-[24px] border border-[#dfebef] bg-white p-5 shadow-sm sm:p-7">
      <div className="flex items-center gap-3"><span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e4f5f7] text-[#087e8b]"><FontAwesomeIcon icon={faAddressCard} className="text-xl" aria-hidden="true" /></span><h2 className="text-lg font-extrabold text-[#123c50]">{text.profileDetailsTitle}</h2></div>
      <form onSubmit={save} className="mt-6 space-y-4" aria-busy={busy}>
        {message && <p role="status" className="rounded-xl bg-[#eff8fa] px-4 py-3 text-sm text-[#345766]">{message}</p>}
        {!version && message && <button type="button" onClick={() => { setMessage(""); setLoadAttempt(value => value + 1); }} className="min-h-11 rounded-full border border-[#b8d9df] px-5 text-sm font-bold text-[#005267]">{text.profileReload}</button>}
        {!version && !message && <p role="status" className="text-sm text-[#345766]">{text.profileLoading}</p>}
        <label className="block text-sm customer-field-label text-[#00399b]"><span>{text.email}</span> <FontAwesomeIcon icon={faAsterisk} aria-hidden="true" className="text-[0.6em] text-red-600" /><input type="email" value={email} readOnly className="mt-1 w-full rounded-xl border border-[#cfe0e6] bg-[#f1f4f6] px-4 py-3 font-normal text-[#536c77]" /></label>
        {hasPassword && <button type="button" disabled={busy} onClick={() => { setChangingPassword(value => !value); setPasswordError(""); }} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-[#b8d9df] text-sm font-bold text-[#005267] disabled:opacity-60"><FontAwesomeIcon icon={faLock} aria-hidden="true" />{text.profileChangePassword}</button>}
        {fields.map(field => <label key={field.key} className="block text-sm customer-field-label text-[#00399b]"><span>{field.label}</span> <FontAwesomeIcon icon={faAsterisk} aria-hidden="true" className="text-[0.6em] text-red-600" /><input type={field.type} maxLength={field.maxLength} autoComplete={field.autoComplete} disabled={!version || busy} value={profile[field.key]} inputMode={field.key === "identityNumber" ? "numeric" : undefined} aria-invalid={field.key === "phone" ? !!phoneError : field.key === "identityNumber" ? !!identityError : undefined} aria-describedby={field.key === "phone" && phoneError ? "profile-phone-error" : field.key === "identityNumber" && identityError ? "profile-identity-error" : undefined} onBlur={event => { if (field.key === "identityNumber") { const value = event.currentTarget.value.trim(); setIdentityError(value && !/^[0-9]{12}$/.test(value) ? text.identityInvalid : ""); } }} onChange={event => { setProfile(current => ({ ...current, [field.key]: event.target.value })); if (field.key === "phone") setPhoneError(""); if (field.key === "identityNumber") setIdentityError(""); }} className="mt-1 w-full rounded-xl border border-[#cfe0e6] bg-[#f8fbfc] px-4 py-3 font-normal text-[#123c50] disabled:opacity-60" />{field.key === "identityNumber" && identityError && <span id="profile-identity-error" role="alert" className="mt-1 block text-xs text-red-700">{identityError}</span>}{field.key === "phone" && phoneError && <span id="profile-phone-error" role="alert" className="mt-1 block text-xs text-red-700">{phoneError}</span>}</label>)}
        <button disabled={!version || busy} className="min-h-11 rounded-full bg-[#005267] px-5 text-sm font-bold text-white disabled:opacity-60">{busy ? text.busy : text.profileSave}</button>
      </form>
      {changingPassword && <form onSubmit={changePassword} className="mt-5 space-y-3 rounded-2xl border border-[#dbe9ed] p-4" aria-busy={busy}>{([{ name: "currentPassword", label: text.profileCurrentPassword, autocomplete: "current-password" }, { name: "newPassword", label: text.newPassword, autocomplete: "new-password" }, { name: "confirmPassword", label: text.confirmPassword, autocomplete: "new-password" }] as const).map(field => <label key={field.name} className="block text-sm customer-field-label text-[#00399b]">{field.label} <FontAwesomeIcon icon={faAsterisk} aria-hidden="true" className="text-[0.6em] text-red-600" /><input type="password" name={field.name} autoComplete={field.autocomplete} required maxLength={256} className="mt-1 w-full rounded-xl border border-[#cfe0e6] px-4 py-3 font-normal text-[#123c50]" /></label>)}<p className="text-xs text-[#536c77]">{text.passwordHelp}</p>{passwordError && <p role="alert" className="text-sm text-red-700">{passwordError}</p>}<div className="flex flex-wrap gap-2"><button disabled={busy} className="min-h-11 rounded-full bg-[#005267] px-5 text-sm font-bold text-white disabled:opacity-60">{busy ? text.busy : text.profilePasswordSubmit}</button><button type="button" disabled={busy} onClick={() => { setChangingPassword(false); setPasswordError(""); }} className="min-h-11 rounded-full border border-[#b8d9df] px-5 text-sm font-bold text-[#005267]">{text.profilePasswordCancel}</button></div></form>}
    </section>
    <CustomerDocuments />
  </>;
}
