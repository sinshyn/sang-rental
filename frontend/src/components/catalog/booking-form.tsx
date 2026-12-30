"use client";
import { useSiteChangeRevision } from "@/lib/site-change";

import "./booking-summary.css";
import "./booking-offers.css";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faAsterisk, faCheck, faFileInvoice, faClock, faHourglassHalf, faCar, faUser, faEnvelope, faPhone, faShieldHalved, faBuildingColumns, faCreditCard, faPenToSquare, faCircleInfo, faArrowRight, faWallet, faLocationDot, faFlagCheckered, faCircleCheck, faCalendarDays } from "@fortawesome/free-solid-svg-icons";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import "./checkout-result.css";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { formatVnd, formatVndAmount } from "@/lib/catalog/money";
import { NotificationService } from "@/lib/notification-service";
import type { BookingErrorKey } from "@/lib/notification-core";
import messages from "@/messages/booking.json";
import customerMessages from "@/messages/customer-auth.json";
import { PickupPicker } from "@/components/catalog/pickup-picker";
import { LocationInput } from "@/components/catalog/location-input";
import { BookingDocumentFields, type BookingDocumentFiles } from "@/components/catalog/booking-document-fields";
import { eligibleVouchersFirst, restoreEligibleVouchers, toggleVoucher, voucherDiscountLines } from "@/lib/catalog/voucher-selection";
import { saveBookingDraft, takeBookingDraft } from "@/components/catalog/booking-draft";
import { fillMissingProfile, type CustomerProfile } from "@/lib/catalog/booking-profile";

const text = messages.vi;
const field = "mt-1.5 block h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-normal text-slate-800 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/10";
const withinWorkingHours = (value: string) => value.slice(11, 16) >= "06:00" && value.slice(11, 16) <= "20:00";

type RequestBody = { requestId: string; modelCode: string; customerName: string; phone: string; email: string; identityNumber: string | null; customerNote: string | null; pickupLocation: string;
  returnLocation: string; pickup: string; return: string; paymentChoice: string; voucherCodes: string[]; vat?: { companyName: string; taxCode: string; email: string; address: string } | null };
type BookingResult = { statusRefreshSupported?: boolean; bookingId: string; status: string; expiresAtUtc: string; rentalAmount: number; discountAmount: number; deliveryFee: number;
  totalAmount: number; dueNow: number; dueAtPickup: number; paymentReference: string; createdAtUtc?: string | null; qrUrl: string | null; paymentBank?: string | null; paymentAccountName?: string | null; paymentAccountNumber?: string | null; documentUploadToken?: string | null; confirmedPaymentAmount?: number | null; confirmedPaymentAtUtc?: string | null; vatSaved?: boolean };
type VoucherOption = { code: string; groupName: string; eligibilityKind?: string | null; percent: number; eligible: boolean; unavailableReason: string | null; minimumDays: number; remainingChargeableDays: string };

function PaymentCountdown({ expiresAt }: { expiresAt: string }) {
  const [remaining, setRemaining] = useState<number | null>(null);
  useEffect(() => {
    const expiry = Date.parse(expiresAt.endsWith("Z") || /[+-]\d\d:\d\d$/.test(expiresAt) ? expiresAt : `${expiresAt}Z`);
    const update = () => setRemaining(Number.isFinite(expiry) ? Math.max(0, Math.ceil((expiry - Date.now()) / 1000)) : null);
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [expiresAt]);
  const time = remaining === null ? "--:--" : `${String(Math.floor(remaining / 60)).padStart(2, "0")}:${String(remaining % 60).padStart(2, "0")}`;
  const urgent = remaining !== null && remaining <= 300;
  return <div className={`payment-deadline-box ${urgent ? "deadline-urgent" : ""}`}><i className="deadline-icon"><FontAwesomeIcon icon={faClock} beat aria-hidden="true" /></i><div className="deadline-content"><div className="deadline-title">{text.resultCountdown} <span id="deadline-countdown">{time}</span></div><div className="deadline-sub">{remaining === 0 ? text.resultCountdownElapsed : text.resultCountdownHelp}</div></div></div>;
}

export function BookingForm({ code, modelName, modelCategory, modelBrand, dailyRate, imageUrl }: { code: string; modelName?: string; modelCategory?: string; modelBrand?: string; dailyRate?: string | null; imageUrl?: string | null }) {
  const router = useRouter();
  const siteRevision = useSiteChangeRevision();
  const [pending, setPending] = useState<RequestBody | null>(null);
  const [result, setResult] = useState<BookingResult | null>(null);
  const [restoring, setRestoring] = useState(true);
  const [restoreFailed, setRestoreFailed] = useState(false);
  const [restoreAttempt, setRestoreAttempt] = useState(0);
  const resumed = useRef(false);
  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/booking-resume", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ modelCode: code }), cache: "no-store", credentials: "same-origin", signal: controller.signal })
      .then(async response => {
        if (response.status === 404 || response.status === 401) return;
        if (!response.ok) throw new Error("Resume unavailable");
        const data = await response.json();
        if (controller.signal.aborted || data.modelCode !== code) return;
        resumed.current = true;
        setPending({ requestId: data.bookingId, modelCode: data.modelCode, customerName: data.customerName, phone: data.phone, email: data.email ?? "", identityNumber: null, customerNote: null, pickupLocation: data.pickupLocation, returnLocation: data.returnLocation, pickup: data.pickup, return: data.dropoff, paymentChoice: "Full", voucherCodes: [] });
        setResult({ ...data, statusRefreshSupported: true });
        setRestoreFailed(false);
      }).catch(() => { if (!controller.signal.aborted) setRestoreFailed(true); })
      .finally(() => { if (!controller.signal.aborted) setRestoring(false); });
    return () => controller.abort();
  }, [code, restoreAttempt]);
  const [error, setError] = useState("");
  const [contactErrors, setContactErrors] = useState({ phone: "", email: "", identityNumber: "" });
  const [contact, setContact] = useState({ customerName: "", identityNumber: "", phone: "", email: "" });
  const [profileIncomplete, setProfileIncomplete] = useState(false);
  const [saveContact, setSaveContact] = useState(false);
  const [profileSaveFailed, setProfileSaveFailed] = useState(false);
  const [vatSaveUnconfirmed, setVatSaveUnconfirmed] = useState(false);
  const [vatRequested, setVatRequested] = useState(false);
  const [vat, setVat] = useState({ companyName: "", taxCode: "", email: "", address: "" });
  const [vatErrors, setVatErrors] = useState<Record<string, string>>({});
  function validateVatField(input: HTMLInputElement) {
    const message = !input.value.trim() ? text.vatRequired : input.type === "email" && input.validity.typeMismatch ? text.vatInvalidEmail : "";
    input.setCustomValidity(message);
    setVatErrors(current => ({ ...current, [input.name]: message }));
  }
  const editedContact = useRef(new Set<keyof typeof contact>());
  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/customer/auth/profile-read", { credentials: "same-origin", cache: "no-store", signal: controller.signal })
      .then(async response => {
        if (!response.ok) return;
        const result: { email?: string | null; profile?: CustomerProfile | null } = await response.json();
        if (controller.signal.aborted) return;
        setProfileIncomplete(!result.profile?.fullName?.trim() || !result.profile?.phone?.trim() || !result.profile?.identityNumber?.trim());
        const saved = { customerName: result.profile?.fullName ?? "", identityNumber: result.profile?.identityNumber ?? "", phone: result.profile?.phone ?? "", email: result.email ?? "" };
        setContact(current => ({
          customerName: editedContact.current.has("customerName") ? current.customerName : saved.customerName,
          identityNumber: editedContact.current.has("identityNumber") ? current.identityNumber : saved.identityNumber,
          phone: editedContact.current.has("phone") ? current.phone : saved.phone,
          email: editedContact.current.has("email") ? current.email : saved.email,
        }));
      }).catch(() => {});
    return () => controller.abort();
  }, []);
  function updateContact(key: keyof typeof contact, value: string) {
    editedContact.current.add(key);
    setContact(current => ({ ...current, [key]: value }));
  }
  const [busy, setBusy] = useState(false);
  const [pickupTime, setPickupTime] = useState("");
  const [returnTime, setReturnTime] = useState("");
  const [pickupLocation, setPickupLocation] = useState("");
  const [returnLocation, setReturnLocation] = useState("");
  const [locationSuggestions, setLocationSuggestions] = useState<string[] | undefined>();
  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/booking-locations", { cache: "no-store", signal: controller.signal }).then(async response => {
      if (!response.ok) return;
      const locations: unknown = await response.json();
      if (Array.isArray(locations) && locations.every(item => typeof item === "string") && !controller.signal.aborted) setLocationSuggestions(locations);
    }).catch(() => {});
    return () => controller.abort();
  }, [siteRevision]);
  const [documentFiles, setDocumentFiles] = useState<BookingDocumentFiles>({ identity: null, license: null });
  const editedDocuments = useRef(new Set<keyof BookingDocumentFiles>());
  const [customerNote, setCustomerNote] = useState("");
  const [paymentChoice, setPaymentChoice] = useState("Full");
  const [suggestions, setSuggestions] = useState<{ pickup: string; dropoff: string }[] | null>(null);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [suggestionsFailed, setSuggestionsFailed] = useState(false);
  const [suggestionsVisible, setSuggestionsVisible] = useState(false);
  const suggestionsRef = useRef<HTMLElement>(null);
  useEffect(() => { if (suggestionsVisible) suggestionsRef.current?.scrollIntoView({ block: "center", behavior: "smooth" }); }, [suggestionsVisible]);
  const [restoringVouchers, setRestoringVouchers] = useState<string[]>([]);
  const [unavailableRequest, setUnavailableRequest] = useState<{ request: RequestBody; noPhysicalVehicles: boolean } | null>(null);
  useEffect(() => {
    const saved = takeBookingDraft();
    if (!saved) return;
    for (const key of ["customerName", "identityNumber", "phone", "email"] as const) editedContact.current.add(key);
    for (const key of ["identity", "license"] as const) editedDocuments.current.add(key);
    let active = true, restored = false;
    queueMicrotask(() => {
      if (!active) return;
      restored = true;
      setContact({ customerName: saved.customerName, identityNumber: saved.identityNumber, phone: saved.phone, email: saved.email });
      setPickupTime(saved.pickup); setReturnTime(saved.dropoff);
      setPickupLocation(saved.pickupLocation); setReturnLocation(saved.returnLocation);
      setCustomerNote(saved.customerNote); setPaymentChoice(saved.paymentChoice); setDocumentFiles(saved.files);
      setRestoringVouchers(saved.voucherCodes ?? []);
      setVatRequested(saved.vatRequested); setVat(saved.vat);
    });
    return () => { active = false; if (!restored) saveBookingDraft(saved); };
  }, []);
  const [documentLoadFailed, setDocumentLoadFailed] = useState(false);
  const [documentLoading, setDocumentLoading] = useState(process.env.NEXT_PUBLIC_BOOKING_DOCUMENTS_ENABLED === "true");
  const [documentLoadAttempt, setDocumentLoadAttempt] = useState(0);
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BOOKING_DOCUMENTS_ENABLED !== "true") return;
    const controller = new AbortController();
    async function loadDocuments() {
      const session = await fetch("/api/customer/auth/session", { credentials: "same-origin", cache: "no-store", signal: controller.signal });
      if (!session.ok) {
        if (session.status === 401 || session.status === 403 || session.headers.get("X-Customer-Identity-Disabled") === "1") return;
        throw new Error("Customer session unavailable");
      }
      const response = await fetch("/api/customer/documents", { credentials: "same-origin", cache: "no-store", signal: controller.signal });
      if (!response.ok) throw new Error();
      const items: unknown = await response.json();
      if (!Array.isArray(items)) throw new Error();
      const results = await Promise.allSettled(items.map(async item => {
        if (typeof item !== "object" || item === null || !("kind" in item) || (item.kind !== "identity" && item.kind !== "license")) return;
        const kind = item.kind;
        const image = await fetch(`/api/customer/documents/${kind}`, { credentials: "same-origin", cache: "no-store", signal: controller.signal });
        if (!image.ok) throw new Error();
        const blob = await image.blob();
        if (!controller.signal.aborted && !editedDocuments.current.has(kind)) {
          const extension = blob.type === "image/png" ? "png" : blob.type === "image/webp" ? "webp" : blob.type === "image/jpeg" ? "jpg" : null;
          if (!extension) throw new Error();
          const file = new File([blob], `${kind}.${extension}`, { type: blob.type });
          setDocumentFiles(current => editedDocuments.current.has(kind) ? current : { ...current, [kind]: file });
        }
      }));
      if (results.some(result => result.status === "rejected")) throw new Error();
    }
    void loadDocuments().then(() => { if (!controller.signal.aborted) setDocumentLoadFailed(false); }).catch(() => { if (!controller.signal.aborted) setDocumentLoadFailed(true); }).finally(() => { if (!controller.signal.aborted) setDocumentLoading(false); });
    return () => controller.abort();
  }, [documentLoadAttempt]);
  function updateDocument(kind: keyof BookingDocumentFiles, file: File | null) {
    editedDocuments.current.add(kind);
    setDocumentFiles(current => ({ ...current, [kind]: file }));
  }
  const [documentUploadFailed, setDocumentUploadFailed] = useState(false);
  const [voucherInput, setVoucherInput] = useState("");
  const [voucherRestoreWarning, setVoucherRestoreWarning] = useState("");
  const [voucherRetry, setVoucherRetry] = useState(0);
  const [voucherResult, setVoucherResult] = useState<{ key: string; options: VoucherOption[]; failed: boolean; quote?: { dailyRate: string; chargeableDays: number; rentalAmount: string } } | null>(null);
  const [discountQuote, setDiscountQuote] = useState<{ key: string; rentalAmount: string; discountAmount: string; totalAmount: string; failed?: boolean } | null>(null);
  const lock = useRef(false);
  const notifiedBooking = useRef<string | null>(null);
  const scheduleValid = Boolean(pickupTime && returnTime && withinWorkingHours(pickupTime) && withinWorkingHours(returnTime) && Date.parse(`${returnTime}:00+07:00`) > Date.parse(`${pickupTime}:00+07:00`));
  const voucherKey = scheduleValid ? `${code}|${pickupTime}|${returnTime}|${siteRevision}` : `${code}|list|${siteRevision}`;
  const voucherCurrent = voucherResult?.key === voucherKey ? voucherResult : null;
  const voucherOptions = voucherCurrent?.options ?? [];
  const displayedVouchers = scheduleValid ? eligibleVouchersFirst(voucherOptions) : voucherOptions;
  const discountKey = `${voucherKey}|${voucherInput}`;
  const discountLines = discountQuote?.key === discountKey && !discountQuote.failed && voucherCurrent?.quote
    ? voucherDiscountLines(voucherCurrent.quote.dailyRate, voucherCurrent.quote.chargeableDays, discountQuote.discountAmount, voucherInput.split(",").map(code => code.trim().toUpperCase()).filter(Boolean), voucherOptions)
    : null;
  useEffect(() => {
    if (!scheduleValid) return;
    const controller = new AbortController();
    const query = new URLSearchParams({ start: `${pickupTime}:00+07:00`, end: `${returnTime}:00+07:00`, paymentMethod: "Online" });
    for (const voucher of voucherInput.split(",").map(value => value.trim()).filter(Boolean)) query.append("voucher", voucher);
    void fetch(`/api/catalog/${encodeURIComponent(code)}/quote?${query}`, { cache: "no-store", signal: controller.signal })
      .then(async response => { if (!response.ok) throw new Error(); const data: unknown = await response.json(); if (typeof data !== "object" || data === null || !("rentalAmount" in data) || !("discountAmount" in data) || !("totalAmount" in data) || typeof data.rentalAmount !== "string" || typeof data.discountAmount !== "string" || typeof data.totalAmount !== "string") throw new Error(); if (!controller.signal.aborted) setDiscountQuote({ key: discountKey, rentalAmount: data.rentalAmount, discountAmount: data.discountAmount, totalAmount: data.totalAmount }); })
      .catch(() => { if (!controller.signal.aborted) setDiscountQuote({ key: discountKey, rentalAmount: "", discountAmount: "", totalAmount: "", failed: true }); });
    return () => controller.abort();
  }, [code, pickupTime, returnTime, scheduleValid, voucherInput, discountKey]);
  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams({ start: `${pickupTime}:00+07:00`, end: `${returnTime}:00+07:00`, paymentMethod: "Online" });
    const path = scheduleValid ? `quote?${query}` : "vouchers";
    void fetch(`/api/catalog/${encodeURIComponent(code)}/${path}`, { cache: "no-store", signal: controller.signal })
      .then(async response => { if (!response.ok) throw new Error(); const body: unknown = await response.json(); const options = scheduleValid && typeof body === "object" && body !== null && "vouchers" in body ? body.vouchers : body; if (!Array.isArray(options)) throw new Error(); const quote = scheduleValid && typeof body === "object" && body !== null && "dailyRate" in body && typeof body.dailyRate === "string" && "chargeableDays" in body && typeof body.chargeableDays === "number" && "rentalAmount" in body && typeof body.rentalAmount === "string" ? { dailyRate: body.dailyRate, chargeableDays: body.chargeableDays, rentalAmount: body.rentalAmount } : undefined; if (!controller.signal.aborted) setVoucherResult({ key: voucherKey, options: options as VoucherOption[], failed: false, quote }); })
      .catch(() => { if (!controller.signal.aborted) setVoucherResult({ key: voucherKey, options: [], failed: true }); });
    return () => controller.abort();
  }, [code, pickupTime, returnTime, scheduleValid, voucherKey, voucherRetry]);
  useEffect(() => {
    if (!restoringVouchers.length || !scheduleValid || !voucherCurrent || voucherCurrent.failed) return;
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      const { accepted, rejected } = restoreEligibleVouchers(restoringVouchers, voucherCurrent.options);
      setVoucherInput(accepted.join(", "));
      setVoucherRestoreWarning(rejected.length ? text.voucherRestoreUnavailable.replace("{codes}", rejected.join(", ")) : "");
      setRestoringVouchers([]);
    });
    return () => { active = false; };
  }, [restoringVouchers, scheduleValid, voucherCurrent]);
  useEffect(() => {
    if (!pending || !result?.statusRefreshSupported || result.status !== "Held") return;
    const controller = new AbortController();
    let checking = false;
    const refreshStatus = async () => {
      if (checking) return;
      checking = true;
      try {
        if (resumed.current) {
          const response = await fetch("/api/booking-resume", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ modelCode: code }), cache: "no-store", credentials: "same-origin", signal: controller.signal });
          if (!response.ok) return;
          const updated = await response.json() as BookingResult;
          if (!controller.signal.aborted) setResult(current => current && current.bookingId === updated.bookingId && current.status === "Held" ? { ...current, ...updated, statusRefreshSupported: true } : current);
          return;
        }
        const headers: Record<string, string> = { "Content-Type": "application/json" };
        const session = await fetch("/api/customer/auth/session", { cache: "no-store", credentials: "same-origin", signal: controller.signal });
        if (session.ok) {
          const csrf = await fetch("/api/customer/csrf", { cache: "no-store", credentials: "same-origin", signal: controller.signal });
          if (!csrf.ok) return;
          const token: { requestToken: string } = await csrf.json();
          headers["X-CSRF-TOKEN"] = token.requestToken;
        } else if (session.status !== 401 && session.status !== 403 && session.headers.get("X-Customer-Identity-Disabled") !== "1") return;
        const response = await fetch("/api/booking-submit", { method: "POST", headers, body: JSON.stringify({ ...pending, statusOnly: true }), signal: controller.signal });
        if (!response.ok) return;
        const updated = await response.json() as BookingResult;
        if (!controller.signal.aborted) setResult(current => current && current.bookingId === updated.bookingId && current.status === "Held" ? { ...current, status: updated.status, confirmedPaymentAmount: updated.confirmedPaymentAmount, confirmedPaymentAtUtc: updated.confirmedPaymentAtUtc } : current);
      } catch { /* Keep the last verified status until the next check. */ }
      finally { checking = false; }
    };
    void refreshStatus();
    const timer = window.setInterval(() => void refreshStatus(), 15000);
    return () => { controller.abort(); window.clearInterval(timer); };
  }, [code, pending, result?.bookingId, result?.status, result?.statusRefreshSupported, siteRevision]);
  useEffect(() => {
    if (!pending || result?.status !== "Confirmed" || notifiedBooking.current === result.bookingId) return;
    notifiedBooking.current = result.bookingId;
    void NotificationService.bookingConfirmed(pending.email).then(action => {
      if (action === "browse") router.push("/#doi-xe");
      if (action === "order") document.getElementById("booking-result-details")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }, [pending, result?.bookingId, result?.status, router]);
  function validateContact(input: HTMLInputElement, kind: "phone" | "email" | "identityNumber") {
    const value = input.value.trim();
    input.setCustomValidity("");
    const valid = kind === "identityNumber" ? !value || /^[0-9]{12}$/.test(value) : kind === "phone"
      ? /^\+?[0-9 ()-]{8,25}$/.test(value) && (value.match(/[0-9]/g)?.length ?? 0) >= 8
      : value.length > 0 && input.validity.valid;
    const message = valid ? "" : kind === "identityNumber" ? customerMessages.vi.identityInvalid : kind === "phone" ? text.invalidPhone : text.invalidEmail;
    input.setCustomValidity(message);
    setContactErrors(current => ({ ...current, [kind]: message }));
    return valid;
  }
  async function findSuggestions(pickup: string, dropoff: string) {
    setSuggestionsVisible(true); setSuggestionsLoading(true); setSuggestionsFailed(false); setSuggestions(null);
    try {
      const query = new URLSearchParams({ start: pickup, end: dropoff });
      const response = await fetch(`/api/catalog/${encodeURIComponent(code)}/availability-suggestions?${query}`, { cache: "no-store" });
      if (!response.ok) throw new Error();
      const data: unknown = await response.json();
      if (!Array.isArray(data) || !data.every(item => item && typeof item.pickup === "string" && typeof item.dropoff === "string")) throw new Error();
      setSuggestions(data);
    } catch { setSuggestionsFailed(true); }
    finally { setSuggestionsLoading(false); }
  }
  function changeVehicle() {
    saveBookingDraft({ pickup: pickupTime, dropoff: returnTime, pickupLocation, returnLocation, ...contact,
      customerNote, paymentChoice, voucherCodes: voucherInput.split(",").map(value => value.trim()).filter(Boolean), files: documentFiles, vatRequested, vat });
    router.push("/#doi-xe");
  }
  async function send(request: RequestBody) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError(""); setUnavailableRequest(null); setSuggestionsVisible(false);
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      const session = await fetch("/api/customer/auth/session", { cache: "no-store", credentials: "same-origin" });
      if (session.ok) {
        const csrf = await fetch("/api/customer/csrf-authenticated", { cache: "no-store", credentials: "same-origin" });
        if (!csrf.ok) throw new Error("Customer session unavailable");
        const token: { requestToken: string } = await csrf.json();
        headers["X-CSRF-TOKEN"] = token.requestToken;
      } else if (session.status !== 401 && session.status !== 403 && session.headers.get("X-Customer-Identity-Disabled") !== "1") {
        throw new Error("Customer session unavailable");
      }
      const response = await fetch("/api/booking-submit", { method: "POST", headers, body: JSON.stringify(request) });
      if (response.ok) {
        const booking = await response.json() as BookingResult;
        setVatSaveUnconfirmed(!!request.vat && booking.vatSaved !== true);
        const uploadToken = booking.documentUploadToken;
        delete booking.documentUploadToken;
        takeBookingDraft(); setResult(booking); setPending(request);
        if (saveContact && session.ok) {
          try {
            const profileResponse = await fetch("/api/customer/auth/profile-read", { credentials: "same-origin", cache: "no-store" });
            if (!profileResponse.ok) throw new Error();
            const current: { profile: CustomerProfile | null; version: string } = await profileResponse.json();
            if (!current.version) throw new Error();
            const profile = fillMissingProfile(current.profile, request);
            const csrf = await fetch("/api/customer/csrf-authenticated", { credentials: "same-origin", cache: "no-store" });
            if (!csrf.ok) throw new Error();
            const token: { requestToken: string } = await csrf.json();
            const saved = await fetch("/api/customer/auth/profile-save", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json", "X-CSRF-TOKEN": token.requestToken }, body: JSON.stringify({ profile, version: current.version }) });
            if (!saved.ok) throw new Error();
            setProfileSaveFailed(false);
          } catch { setProfileSaveFailed(true); }
        } else if (saveContact) setProfileSaveFailed(true);
        const selectedFiles = Object.entries(documentFiles).filter((entry): entry is [string, File] => entry[1] !== null);
        if (selectedFiles.length) {
          try {
            if (!uploadToken) throw new Error("Upload unavailable");
            const form = new FormData();
            for (const [kind, file] of selectedFiles) form.append(kind, file);
            const upload = await fetch(`/api/booking-documents/${encodeURIComponent(booking.bookingId)}`, {
              method: "POST", headers: { "X-Booking-Document-Token": uploadToken }, body: form, cache: "no-store",
            });
            if (!upload.ok) throw new Error("Upload failed");
            setDocumentFiles({ identity: null, license: null }); setDocumentUploadFailed(false);
          } catch { setError(text.documentUploadFailed); setDocumentUploadFailed(true); }
        }
      }
      else if (response.status >= 500) { setPending(request); setError(text.pending); void NotificationService.bookingError("pending").catch(() => {}); }
      else {
        let code = "";
        try { const body: unknown = await response.json(); if (typeof body === "object" && body !== null && "code" in body && typeof body.code === "string") code = body.code; } catch { /* No recognized error code. */ }
        const errors: Record<string, BookingErrorKey> = { "booking.unavailable": "inventoryUnavailable", "booking.no_physical_vehicles": "inventoryUnavailable", "booking.delivery_unavailable": "deliveryUnavailable", "booking.delivery_policy_changed": "deliveryChanged", "booking.model_unavailable": "modelUnavailable", "booking.request_conflict": "requestConflict", "request.invalid": "invalidRequest", "pricing.invalid_quote": "invalidRequest", "pricing.voucher_not_eligible": "voucherIneligible", "pricing.duplicate_voucher": "voucherIneligible", "booking.invalid_payment_amount": "paymentAmountInvalid" };
        const key = errors[code] ?? "unavailable";
        const diagnostic = key === "unavailable" ? `HTTP ${response.status}${code ? `, ${code}` : ""}` : "";
        setPending(null); setResult(null); setError(`${text[key]}${diagnostic ? ` (${diagnostic})` : ""}`);
        if (code === "booking.unavailable" || code === "booking.no_physical_vehicles") {
          const noPhysicalVehicles = code === "booking.no_physical_vehicles";
          setUnavailableRequest({ request, noPhysicalVehicles });
          const action = await NotificationService.bookingUnavailable(noPhysicalVehicles).catch(() => "dismiss" as const);
          if (action === "vehicle") changeVehicle();
          else if (action === "dates") void findSuggestions(request.pickup, request.return);
        } else void NotificationService.bookingError(key, diagnostic).catch(() => {});
      }
    } catch { setPending(request); setError(text.pending); void NotificationService.bookingError("pending").catch(() => {}); }
    finally { lock.current = false; setBusy(false); }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy || pending || documentLoading || restoringVouchers.length > 0) return;
    const identityInput = event.currentTarget.elements.namedItem("identityNumber") as HTMLInputElement;
    const identityValid = validateContact(identityInput, "identityNumber");
    const phoneInput = event.currentTarget.elements.namedItem("phone") as HTMLInputElement;
    const emailInput = event.currentTarget.elements.namedItem("email") as HTMLInputElement;
    const phoneValid = validateContact(phoneInput, "phone");
    const emailValid = validateContact(emailInput, "email");
    if (!identityValid || !phoneValid || !emailValid) { (!identityValid ? identityInput : !phoneValid ? phoneInput : emailInput).focus(); return; }
    const form = new FormData(event.currentTarget);
    const value = (key: string) => String(form.get(key) ?? "").trim();
    const selectedDocuments = Object.values(documentFiles).filter((file): file is File => file !== null);
    if (selectedDocuments.some(file => file.size === 0 || file.size > 10 * 1024 * 1024)) {
      setError(text.documentInvalidFile); return;
    }
    const pickup = `${value("pickup")}:00+07:00`, dropoff = `${value("return")}:00+07:00`;
    if (!Number.isFinite(Date.parse(pickup)) || !Number.isFinite(Date.parse(dropoff))
      || !withinWorkingHours(value("pickup")) || !withinWorkingHours(value("return")) || Date.parse(pickup) <= Date.now() || Date.parse(dropoff) <= Date.parse(pickup)) { setError(text.invalidDates); return; }
    void send({ requestId: crypto.randomUUID(), modelCode: code, customerName: value("customerName"), phone: value("phone"), email: value("email"), identityNumber: value("identityNumber") || null, customerNote: value("customerNote") || null,
      pickupLocation: value("pickupLocation"), returnLocation: value("returnLocation"), pickup, return: dropoff,
      paymentChoice: value("paymentChoice"), voucherCodes: value("vouchers").split(",").map(code => code.trim().toUpperCase()).filter(Boolean),
      vat: vatRequested ? { companyName: value("vatCompany"), taxCode: value("vatTaxCode"), email: value("vatEmail"), address: value("vatAddress") } : null });
  }
  const money = (value: number) => formatVnd(value.toFixed(2));
  function selectVoucher(option: VoucherOption) {
    setVoucherRestoreWarning("");
    const selected = voucherInput.split(",").map(code => code.trim().toUpperCase()).filter(Boolean);
    setVoucherInput(toggleVoucher(selected, option, voucherOptions).join(", "));
  }
  const scheduleParts = (value: string) => value ? { date: `${value.slice(8, 10)}/${value.slice(5, 7)}/${value.slice(0, 4)}`, time: value.slice(11, 16), weekday: new Date(`${value}:00+07:00`).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", weekday: "long" }) } : null;
  const pickupParts = scheduleParts(pickupTime), returnParts = scheduleParts(returnTime);
  const durationMinutes = scheduleValid ? Math.round((Date.parse(`${returnTime}:00+07:00`) - Date.parse(`${pickupTime}:00+07:00`)) / 60000) : 0;
  const durationDays = Math.floor(durationMinutes / 1440), durationHours = Math.floor(durationMinutes % 1440 / 60), durationRemainder = durationMinutes % 60;
  const actualDuration = [durationDays ? `${durationDays} ${text.day}` : "", durationHours ? `${durationHours} ${text.summaryHours}` : "", durationRemainder ? `${durationRemainder} ${text.summaryMinutes}` : ""].filter(Boolean).join(" ");
  if (restoring) return <p role="status" className="p-6">{text.restoreLoading}</p>;
  if (restoreFailed && !result) return <div className="p-6"><p role="alert">{text.restoreFailed}</p><button type="button" className="mt-3 font-bold underline" onClick={() => { setRestoring(true); setRestoreFailed(false); setRestoreAttempt(value => value + 1); }}>{text.retry}</button></div>;
  if (result && pending) {
    const isConfirmed = result.status === "Confirmed";
    const isExpired = result.status === "Cancelled" || result.status === "Expired";
    const dateTime = (value: string) => new Date(value).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short" });
    const infoRow = (label: string, value: string, icon: IconDefinition = faClock) => <div className="info-row"><div className="info-left"><div className="info-icon"><FontAwesomeIcon icon={icon} aria-hidden="true" /></div><div className="info-label">{label}</div></div><div className="info-value">{value}</div></div>;
    return <div aria-live="polite" className="checkout-result-wrap">
      <div className="checkout-result-grid"><section className="right-panel-outer"><div className="panel right-panel">
        {isConfirmed ? <div className="payment-success">
          <div className="payment-success-check"><FontAwesomeIcon icon={faCheck} aria-hidden="true" /></div>
          <h2>{text.paymentSuccessTitle}</h2>
          <div className="payment-success-rows">
            {([ [faCircleCheck, text.resultStatus, text.paymentRecorded], [faWallet, text.paymentRecordedAmount, result.confirmedPaymentAmount != null ? money(result.confirmedPaymentAmount) : text.paymentUnavailable], [faFileInvoice, text.bookingCode, result.paymentReference], [faCalendarDays, text.paymentRecordedTime, result.confirmedPaymentAtUtc ? dateTime(result.confirmedPaymentAtUtc) : text.paymentUnavailable] ] as const).map(([icon, label, value], index) => <div className="payment-success-row" key={label}><span className={`payment-success-icon payment-success-icon-${index}`}><FontAwesomeIcon icon={icon} aria-hidden="true" /></span><span className="payment-success-label">{label}</span><strong className={index === 1 ? "payment-success-amount" : index === 0 ? "payment-success-status" : ""}>{value}</strong></div>)}
          </div>
          <div className="payment-success-note"><FontAwesomeIcon icon={faCar} aria-hidden="true" /><div><strong>{text.paymentVehicleReady}</strong><p>{text.paymentVehicleReadyDescription}</p></div></div>
        </div> : <><div className="invoice-title">{text.resultPaymentTitle}</div>
        <div className="tear-line" />
        {!isConfirmed && !isExpired && <><PaymentCountdown expiresAt={result.expiresAtUtc} />
          <div className="tear-line" /><div className="qr-section-title">{text.resultScan}</div>
          {result.qrUrl ? <div className="qr-frame"><div className="qr-img-wrap"><Image unoptimized src={result.qrUrl} width={280} height={280} alt={text.qr} /></div></div> : <p className="pay-note">{text.resultQrUnavailable}</p>}
          <div className="pay-note">{text.resultTransferNote}</div><div className="amount-box"><div className="lbl">{text.resultAmount}</div><div className="val">{money(result.dueNow)}</div></div>
          <div className="bank-info">{infoRow(text.bankName, result.paymentBank || text.paymentDetailUnavailable, faBuildingColumns)}{infoRow(text.bankAccountName, result.paymentAccountName || text.paymentDetailUnavailable, faUser)}{infoRow(text.bankAccountNumber, result.paymentAccountNumber || text.paymentDetailUnavailable, faCreditCard)}{infoRow(text.reference, result.paymentReference, faPenToSquare)}</div></>}
        {(isConfirmed || isExpired) && <p className={`rounded-xl p-5 text-center text-sm font-semibold ${isConfirmed ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900"}`}>{isConfirmed ? text.resultConfirmedPayment : text.resultExpiredPayment}</p>}
        <div className="tear-line" /><div className="secure-note"><FontAwesomeIcon icon={faShieldHalved} aria-hidden="true" />{text.resultPaymentNote}</div></>}
      </div></section>
      <section id="booking-result-details" className="panel left-panel">
        {!isConfirmed && <><div className="result-heading"><div className="warning-icon"><FontAwesomeIcon icon={faHourglassHalf} shake aria-hidden="true" className="hourglass-icon" /></div><h2 className="thanks-title">{isExpired ? text.expired : text.resultAwaitingTitle}</h2></div><p className="thanks-sub result-subtitle">{isExpired ? text.expired : text.resultAwaitingDescription}</p></>}
        <div className="order-code-box"><div className="order-code-icon"><FontAwesomeIcon icon={faFileInvoice} aria-hidden="true" /></div><div><div className="order-code-label">{text.bookingCode}</div><div className="order-code-value">{result.paymentReference}</div>{result.createdAtUtc && <div className="order-code-date">{text.bookingCreatedAt} {dateTime(result.createdAtUtc)}</div>}</div></div>
        <h3 className="section-title"><FontAwesomeIcon icon={faUser} aria-hidden="true" className="result-section-icon result-customer-icon" />{text.resultCustomerTitle}</h3><div className="result-contact">{infoRow(text.name, pending.customerName, faUser)}{infoRow(text.email, pending.email, faEnvelope)}{infoRow(text.phone, pending.phone, faPhone)}</div>
        <h3 className="section-title"><FontAwesomeIcon icon={faCar} aria-hidden="true" className="result-section-icon result-car-icon" />{text.summaryTitle}</h3>
        <div className="result-vehicle"><div className="prod-thumb">{imageUrl ? <Image src={imageUrl} alt={modelName || code} width={80} height={80} unoptimized /> : <FontAwesomeIcon icon={faCar} aria-hidden="true" />}</div><div className="result-vehicle-info"><div className="result-vehicle-name">{modelName || code}</div>{(modelBrand || modelCategory) && <div className="result-detail-label">{[modelBrand, modelCategory].filter(Boolean).join(" · ")}</div>}</div></div>
        <div className="result-trip"><div className="result-trip-item"><span className="result-trip-dot" /><div><div className="result-detail-label">{text.pickup}</div><div className="result-trip-time">{dateTime(pending.pickup)}</div><div className="result-trip-location">{pending.pickupLocation}</div></div></div><div className="result-trip-item"><span className="result-trip-dot result-trip-dot-return" /><div><div className="result-detail-label">{text.return}</div><div className="result-trip-time">{dateTime(pending.return)}</div><div className="result-trip-location">{pending.returnLocation}</div></div></div></div>
        <div className="totals-box"><div className="totals-row"><span>{text.rental}</span><span>{money(result.rentalAmount)}</span></div><div className="totals-row"><span>{text.discount}</span><span>{money(result.discountAmount)}</span></div><div className="totals-row"><span>{text.delivery}</span><span>{money(result.deliveryFee)}</span></div><div className="totals-row grand"><span>{text.total}</span><span className="amount">{money(result.totalAmount)}</span></div><div className="totals-row due-at-pickup"><span>{text.dueAtPickup}</span><span>{money(result.dueAtPickup)}</span></div></div>
        {vatSaveUnconfirmed && <p role="alert" className="mt-5 text-sm text-red-700">{text.vatSaveUnconfirmed}</p>}
        {profileSaveFailed && <p role="alert" className="mt-5 text-sm text-red-700">{text.saveContactFailed}</p>}
        {error && <p role="alert" className="mt-5 text-sm text-red-700">{error}</p>}{documentUploadFailed && <button type="button" onClick={() => { setDocumentFiles({ identity: null, license: null }); setDocumentUploadFailed(false); setError(""); }} className="mt-4 rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700">{text.documentContinueAtPickup}</button>}
      </section></div>
    </div>;
  }
  return <div className="grid items-start gap-7 lg:grid-cols-12">
    <div className="lg:col-span-7 xl:col-span-8">
    {!pending && <form id="booking-form" onSubmit={submit} aria-busy={busy} className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><div className="mb-5 flex items-center gap-3"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">1</span><div><h2 className="text-base font-bold text-slate-900">{text.scheduleTitle}</h2><p className="text-xs text-slate-500">{text.scheduleDescription}</p></div></div>
      <div className="grid gap-4 text-xs font-semibold text-slate-700 sm:grid-cols-2">
      <PickupPicker key={`pickup-${pickupTime}`} initialValue={pickupTime} onChange={value => { setPickupTime(value); setReturnTime(""); setVoucherInput(""); setRestoringVouchers([]); setVoucherRestoreWarning(""); setSuggestionsVisible(false); }} />
      <PickupPicker key={`return-${pickupTime}-${returnTime}`} kind="return" after={pickupTime} initialValue={returnTime} onChange={value => { setReturnTime(value); setVoucherInput(""); setRestoringVouchers([]); setVoucherRestoreWarning(""); setSuggestionsVisible(false); }} />
      <LocationInput name="pickupLocation" label={text.pickupLocation} value={pickupLocation} onChange={setPickupLocation} suggestions={locationSuggestions} />
      <LocationInput name="returnLocation" label={text.returnLocation} value={returnLocation} onChange={setReturnLocation} suggestions={locationSuggestions} />
      </div></section>
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><div className="mb-5 flex items-center gap-3"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">2</span><div><h2 className="text-base font-bold text-slate-900">{text.contactTitle}</h2><p className="text-xs text-slate-500">{text.contactDescription}</p></div></div>
      <div className="booking-contact-fields grid gap-4 text-sm customer-field-label text-[#00399b] sm:grid-cols-[minmax(0,7fr)_minmax(0,3fr)]">
      <label>{text.name} <FontAwesomeIcon icon={faAsterisk} aria-hidden="true" className="text-[0.6em] text-red-600" /><input className={field} name="customerName" value={contact.customerName} onChange={event => updateContact("customerName", event.currentTarget.value)} required minLength={2} maxLength={150} autoComplete="name" /></label>
      <label>{customerMessages.vi.profileIdentityNumber} <FontAwesomeIcon icon={faAsterisk} aria-hidden="true" className="text-[0.6em] text-red-600" /><input className={field} name="identityNumber" inputMode="numeric" value={contact.identityNumber} aria-invalid={!!contactErrors.identityNumber} aria-describedby={contactErrors.identityNumber ? "identity-error" : undefined} onChange={event => { updateContact("identityNumber", event.currentTarget.value); event.currentTarget.setCustomValidity(""); setContactErrors(current => ({ ...current, identityNumber: "" })); }} onBlur={event => validateContact(event.currentTarget, "identityNumber")} onInvalid={event => validateContact(event.currentTarget, "identityNumber")} maxLength={50} />{contactErrors.identityNumber && <span id="identity-error" className="mt-1 block text-sm text-red-700">{contactErrors.identityNumber}</span>}</label>
      <label>{text.email} <FontAwesomeIcon icon={faAsterisk} aria-hidden="true" className="text-[0.6em] text-red-600" /><input className={field} name="email" type="email" value={contact.email} required maxLength={254} autoComplete="email" aria-invalid={!!contactErrors.email} aria-describedby={contactErrors.email ? "email-error" : undefined} onChange={event => { updateContact("email", event.currentTarget.value); event.currentTarget.setCustomValidity(""); setContactErrors(current => ({ ...current, email: "" })); }} onBlur={event => validateContact(event.currentTarget, "email")} onInvalid={event => validateContact(event.currentTarget, "email")} />{contactErrors.email && <span id="email-error" className="mt-1 block text-sm text-red-700">{contactErrors.email}</span>}</label>
      <label>{text.phone} <FontAwesomeIcon icon={faAsterisk} aria-hidden="true" className="text-[0.6em] text-red-600" /><input className={field} name="phone" type="tel" value={contact.phone} required maxLength={25} autoComplete="tel" aria-invalid={!!contactErrors.phone} aria-describedby={contactErrors.phone ? "phone-error" : undefined} onChange={event => { updateContact("phone", event.currentTarget.value); event.currentTarget.setCustomValidity(""); setContactErrors(current => ({ ...current, phone: "" })); }} onBlur={event => validateContact(event.currentTarget, "phone")} onInvalid={event => validateContact(event.currentTarget, "phone")} />{contactErrors.phone && <span id="phone-error" className="mt-1 block text-sm text-red-700">{contactErrors.phone}</span>}</label>
      <label className="sm:col-span-2">{text.customerNote}<textarea className="mt-2 block min-h-20 w-full resize-none rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-normal text-slate-900 outline-none transition hover:border-slate-300 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/10" name="customerNote" value={customerNote} onChange={event => setCustomerNote(event.target.value)} maxLength={1000} placeholder={text.customerNotePlaceholder} /></label>
      {process.env.NEXT_PUBLIC_BOOKING_DOCUMENTS_ENABLED === "true" && <div className="sm:col-span-2"><BookingDocumentFields files={documentFiles} onChange={updateDocument} />{documentLoading && <p role="status" className="mt-2 text-sm text-slate-600">{customerMessages.vi.profileLoading}</p>}{documentLoadFailed && <div className="mt-2 text-sm text-red-700"><p role="alert">{customerMessages.vi.profileDocumentLoadError}</p><button type="button" className="mt-2 font-semibold underline" onClick={() => { setDocumentLoadFailed(false); setDocumentLoading(true); setDocumentLoadAttempt(attempt => attempt + 1); }}>{customerMessages.vi.profileReload}</button></div>}</div>}
      {profileIncomplete && <label className="flex items-start gap-2 text-sm font-normal text-slate-700 sm:col-span-2"><input type="checkbox" className="mt-1 h-4 w-4 accent-[#087e8b]" checked={saveContact} onChange={event => setSaveContact(event.target.checked)} /><span>{text.saveContactForLater}</span></label>}
      </div></section>
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <label className="customer-field-label flex items-center gap-2 text-sm text-[#00399b]"><input type="checkbox" checked={vatRequested} onChange={event => { setVatRequested(event.target.checked); setVatErrors({}); }} className="h-4 w-4 accent-[#087e8b]" />{text.vatTitle}</label>
        {vatRequested && <><div className="customer-field-label mt-4 grid gap-4 text-sm text-[#00399b] sm:grid-cols-2">{([
          { name: "vatCompany", key: "companyName", label: text.vatCompany, type: "text", maxLength: 200 },
          { name: "vatTaxCode", key: "taxCode", label: text.vatTaxCode, type: "text", maxLength: 50 },
          { name: "vatEmail", key: "email", label: text.vatEmail, type: "email", maxLength: 254 },
          { name: "vatAddress", key: "address", label: text.vatAddress, type: "text", maxLength: 500 },
        ] as const).map(item => <label key={item.name}>{item.label} <FontAwesomeIcon icon={faAsterisk} aria-hidden="true" className="text-[0.6em] text-red-600" /><input className={field} name={item.name} type={item.type} maxLength={item.maxLength} value={vat[item.key]} required pattern={item.type === "text" ? ".*\\S.*" : undefined} aria-invalid={!!vatErrors[item.name]} aria-describedby={vatErrors[item.name] ? `${item.name}-error` : undefined} onInvalid={event => validateVatField(event.currentTarget)} onChange={event => { const value = event.currentTarget.value; setVat(current => ({ ...current, [item.key]: value })); event.currentTarget.setCustomValidity(""); setVatErrors(current => ({ ...current, [item.name]: "" })); }} onBlur={event => validateVatField(event.currentTarget)} />{vatErrors[item.name] && <span id={`${item.name}-error`} className="mt-1 block text-sm font-normal text-red-700">{vatErrors[item.name]}</span>}</label>)}</div></>}
      </section>
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><div className="mb-5 flex items-center gap-3"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">3</span><div><h2 className="text-base font-bold text-slate-900">{text.paymentTitle}</h2><p className="text-xs text-slate-500">{text.paymentDescription}</p></div></div>
      <div className="booking-offers">
        <input type="hidden" name="vouchers" value={voucherInput} />
        <div className="booking-voucher-panel"><div className="booking-voucher-heading"><strong>{text.voucherAvailable}</strong><span>{voucherOptions.length} {text.voucherCount}</span><p className={`booking-voucher-help ${!scheduleValid ? "is-reminder" : ""}`}><FontAwesomeIcon icon={faCircleInfo} aria-hidden="true" /> {scheduleValid ? text.voucherSelectHelp : text.voucherChooseDates}</p></div>
        {voucherRestoreWarning && <p role="status" className="mt-2 text-xs text-amber-800">{voucherRestoreWarning}</p>}
        {restoringVouchers.length > 0 && voucherCurrent?.failed && <button type="button" className="mt-2 text-xs font-semibold text-[#087ea4] underline" onClick={() => setVoucherRetry(value => value + 1)}>{text.voucherRestoreRetry}</button>}
        {!voucherCurrent ? <p role="status" className="booking-voucher-message">{text.voucherLoading}</p> : voucherCurrent.failed ? <p role="status" className="booking-voucher-message booking-offer-error">{text.voucherLoadError}</p> : !voucherOptions.length ? <p role="status" className="booking-voucher-message">{text.noVouchers}</p> : <div className="booking-voucher-scroll" role="region" aria-label={text.voucherAvailable} tabIndex={0}>{displayedVouchers.map((option, index) => {
          const selected = voucherInput.split(",").some(code => code.trim().toUpperCase() === option.code);
          const status = !scheduleValid ? text.voucherAwaitingDates : option.eligible ? text.voucherEligible : option.unavailableReason === "minimum_days" ? text.voucherMinimumDays.replace("{days}", String(option.minimumDays)) : option.unavailableReason === "usage_limit" ? text.voucherExhausted : option.unavailableReason === "customer_unverified" ? text.voucherCustomerUnverified : text.voucherIneligible;
          const tone = index % 3 === 1 ? "warm" : index % 3 === 2 ? "aqua" : "blue";
          return <button type="button" key={option.code} disabled={!scheduleValid || !option.eligible || busy || restoringVouchers.length > 0} aria-pressed={selected} onClick={() => selectVoucher(option)} className={`booking-voucher-card ${scheduleValid && option.eligible ? "is-eligible" : ""} ${selected ? "is-selected" : ""}`}><span className="booking-voucher-glimmer" aria-hidden="true" /><span className={`booking-voucher-value ${tone}`}><span>{text.voucherDiscount}</span><strong>{option.percent}%</strong></span><span className="booking-voucher-details"><span className="booking-voucher-code"><strong>{option.code}</strong><span className="booking-voucher-check"><FontAwesomeIcon icon={faCheck} aria-hidden="true" /></span></span><span className="booking-voucher-description">{option.groupName}</span><small><FontAwesomeIcon icon={faCircleInfo} aria-hidden="true" /> {status}</small></span></button>;
        })}</div>}</div>
        <fieldset className="booking-payment-options"><legend><FontAwesomeIcon icon={faCreditCard} aria-hidden="true" /> {text.payment}</legend><p>{text.paymentChooseHelp}</p><div className="booking-payment-grid">{([{ value: "Full", label: text.full, description: text.paymentFullHelp, icon: faCreditCard }, { value: "Advance", label: text.advance, description: text.paymentAdvanceHelp, icon: faWallet }] as const).map(option => <label key={option.value} className="booking-payment-choice"><input type="radio" name="paymentChoice" value={option.value} checked={paymentChoice === option.value} onChange={() => setPaymentChoice(option.value)} /><span className="booking-payment-choice-content"><span className="booking-payment-choice-icon"><FontAwesomeIcon icon={option.icon} aria-hidden="true" /></span><span><strong>{option.label}</strong><small>{option.description}</small></span><span className="booking-payment-choice-check"><FontAwesomeIcon icon={faCheck} aria-hidden="true" /></span></span></label>)}</div></fieldset>
      </div></section>
    </form>}
    {error && <p role="alert" className="m-5 text-sm text-red-700">{error}</p>}
    {unavailableRequest && <div className="mx-5 flex flex-wrap gap-3"><button type="button" className="rounded-xl bg-[#087ea4] px-4 py-2 font-bold text-white" onClick={changeVehicle}>{text.changeVehicle}</button>{!unavailableRequest.noPhysicalVehicles && <button type="button" className="rounded-xl border border-[#087ea4] px-4 py-2 font-bold text-[#087ea4]" onClick={() => void findSuggestions(`${pickupTime}:00+07:00`, `${returnTime}:00+07:00`)}>{text.changeDates}</button>}</div>}
    {suggestionsVisible && <section ref={suggestionsRef} aria-live="polite" className="m-5 rounded-2xl border border-[#cfe0e6] bg-white p-4">
      <h3 className="text-base font-bold">{text.suggestedDates}</h3>
      {suggestionsLoading ? <p>{text.suggestionsLoading}</p> : suggestionsFailed ? <><p>{text.suggestionsFailed}</p><button type="button" className="mt-2 underline" onClick={() => void findSuggestions(`${pickupTime}:00+07:00`, `${returnTime}:00+07:00`)}>{text.retrySuggestions}</button></> : suggestions?.length ? <><p className="mt-1 text-sm text-slate-600">{text.suggestionsNote}</p><div className="mt-3 grid gap-2">{suggestions.map(item => {
        const local = (value: string) => new Date(Date.parse(value) + 7 * 60 * 60 * 1000).toISOString().slice(0, 16);
        const start = local(item.pickup), end = local(item.dropoff);
        const display = (value: string) => `${value.slice(8, 10)}/${value.slice(5, 7)}/${value.slice(0, 4)} ${value.slice(11)}`;
        return <button type="button" key={item.pickup} className="rounded-xl border border-[#087ea4] p-3 text-left text-sm text-[#005267] hover:bg-[#edf7fa]" onClick={() => { setPickupTime(start); setReturnTime(end); setVoucherInput(""); setError(""); setUnavailableRequest(null); setSuggestionsVisible(false); document.getElementById("booking-form")?.scrollIntoView({ behavior: "smooth" }); }}>{text.suggestionPickup}: {display(start)} · {text.suggestionReturn}: {display(end)}</button>;
      })}</div></> : <p>{text.suggestionsEmpty}</p>}
    </section>}
    {documentUploadFailed && <button type="button" onClick={() => { setDocumentFiles({ identity: null, license: null }); setDocumentUploadFailed(false); setError(""); }} className="mx-5 rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">{text.documentContinueAtPickup}</button>}
    {pending && <button type="button" disabled={busy} onClick={() => void send(pending)} className="m-6 min-h-12 rounded-xl border border-[#087ea4] px-5 font-bold text-[#087ea4] disabled:opacity-60">{busy ? text.sending : result ? text.refresh : text.retry}</button>}
    </div>
    <aside aria-label={text.summaryTitle} className="booking-summary lg:sticky lg:top-24 lg:col-span-5 xl:col-span-4">
      <div className="summary-body">
        <div className="summary-vehicle">{imageUrl && <Image src={imageUrl} alt={modelName || code} width={96} height={80} unoptimized className="summary-vehicle-image" />}<div className="summary-vehicle-copy"><div className="summary-vehicle-meta">{[modelBrand, modelCategory].filter(Boolean).join(" • ")}</div><h2>{modelName || code}</h2>{(voucherCurrent?.quote?.dailyRate ?? (!scheduleValid ? dailyRate : null)) && <p>{formatVnd((voucherCurrent?.quote?.dailyRate ?? dailyRate)!)} <span>/ {text.day.toLowerCase()}</span></p>}</div></div>
        <div className="summary-schedule"><div className="summary-trip">{([{ label: text.summaryPickup, icon: faLocationDot, parts: pickupParts, location: pickupLocation }, { label: text.summaryReturn, icon: faFlagCheckered, parts: returnParts, location: returnLocation }] as const).map(item => <div className="summary-trip-item" key={item.label}><strong><FontAwesomeIcon icon={item.icon} aria-hidden="true" /> {item.label}</strong><p>{item.parts?.date || text.notSelected}</p>{item.parts && <span>{item.parts.time} • {item.parts.weekday}</span>}<small>{item.location || text.locationNotSelected}</small></div>)}</div><div className="summary-duration"><FontAwesomeIcon icon={faClock} aria-hidden="true" /><div><b>{text.summaryChargeTime}</b><span>{scheduleValid ? `${text.summaryActualLabel}: ${actualDuration}` : text.summaryChooseSchedule}</span></div>{voucherCurrent?.quote && <strong>{voucherCurrent.quote.chargeableDays.toLocaleString("vi-VN")} {text.day.toLowerCase()}</strong>}</div></div>
        <div className="summary-pricing"><div className="summary-rental"><span>{voucherCurrent?.quote ? `${text.summaryRate} (${formatVndAmount(voucherCurrent.quote.dailyRate)} × ${voucherCurrent.quote.chargeableDays.toLocaleString("vi-VN")} ${text.day.toLowerCase()})` : text.summarySubtotal}</span><strong>{voucherCurrent?.quote ? formatVndAmount(voucherCurrent.quote.rentalAmount) : voucherCurrent?.failed ? text.summaryQuoteUnavailable : scheduleValid ? text.summaryQuoteLoading : "—"}</strong></div>{discountLines ? discountLines.map(line => <div className="summary-discount" key={line.code}><span>{text.discount} ({line.code})</span><strong>−{formatVndAmount(line.amount)}</strong></div>) : discountQuote?.key === discountKey && Number(discountQuote.discountAmount) > 0 && <div className="summary-discount"><span>{text.discount}</span><strong>−{formatVndAmount(discountQuote.discountAmount)}</strong></div>}<div className="summary-total"><div><b>{text.summaryEstimatedRental}</b><small>{text.summaryFeesExcluded}</small></div><strong>{discountQuote?.key === discountKey ? discountQuote.failed ? text.summaryQuoteUnavailable : formatVnd(discountQuote.totalAmount) : scheduleValid ? text.summaryQuoteLoading : "—"}</strong></div></div>
        <div className="summary-actions"><div className="summary-notice"><p>{text.notice}</p></div>{!pending && <button form="booking-form" type="submit" disabled={busy || documentLoading || restoringVouchers.length > 0} className="summary-submit">{busy ? text.sending : text.submit}<FontAwesomeIcon icon={faArrowRight} aria-hidden="true" /></button>}<p className="summary-price-notice"><FontAwesomeIcon icon={faShieldHalved} aria-hidden="true" />{text.summaryPriceNotice}</p></div>
      </div>
    </aside>
  </div>;
}
