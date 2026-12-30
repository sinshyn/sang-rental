import { icon } from "@fortawesome/fontawesome-svg-core";
import { faTruckFast, faCartShopping } from "@fortawesome/free-solid-svg-icons";

export type Locale = "vi" | "en" | "ko" | "zh-CN" | "ja" | "th";
export type MessageKey = "profileSaved" | "ready" | "error" | "warning" | "info" | "confirm" | "confirmDelete" | "confirmDeleteBrand" | "loading" | "authFailed" | "authUnavailable" | "bookingSuccessTitle" | "bookingSuccessText" | "bookingEmailLabel" | "bookingView" | "bookingContinue";
type Kind = "success" | "error" | "warning" | "info";
type Dictionary = Record<Locale, Record<MessageKey | "ok" | "cancel", string>>;
export type BookingErrorKey = "inventoryUnavailable" | "deliveryUnavailable" | "deliveryChanged" | "modelUnavailable" | "requestConflict" | "invalidRequest" | "voucherIneligible" | "paymentAmountInvalid" | "unavailable" | "pending";
export interface PopupEngine {
  fire(options: Record<string, unknown>): Promise<{ isConfirmed?: boolean; isDenied?: boolean }>;
  close(): void;
  showLoading(): void;
}

// Shared by Next.js and the Blazor JS adapter. Only translation keys reach the UI.
export function createNotifications(load: () => Promise<PopupEngine>, messages: Dictionary, bookingMessages?: Record<BookingErrorKey, string> & { changeVehicle?: string; changeDates?: string }) {
  let locale: Locale = "vi";
  let active: "popup" | "loading" | null = null;
  let owner = 0;
  let engine: PopupEngine | null = null;
  const text = (key: MessageKey | "ok" | "cancel") => {
    if (!Object.hasOwn(messages.vi, key)) throw new Error("Unknown notification translation key.");
    return messages[locale]?.[key] ?? messages.vi[key];
  };
  const defaults = () => ({ confirmButtonText: text("ok"), cancelButtonText: text("cancel"), confirmButtonColor: "var(--coastal-ocean, #087EA4)", cancelButtonColor: "var(--coastal-navy, #123C50)", background: "#ffffff", color: "var(--coastal-navy, #123C50)", customClass: { popup: "sangrental-notification" }, returnFocus: true, showClass: { popup: "" }, hideClass: { popup: "" } });
  async function show(key: MessageKey, kind: Kind, toast = false) {
    if (active) return;
    active = "popup";
    try {
      engine = await load();
      await engine.fire({ ...defaults(), text: text(key), icon: kind, toast, position: toast ? "top-end" : "center", timer: toast ? 3500 : undefined, showConfirmButton: !toast });
    } finally { active = null; }
  }
  return {
    setLocale(value: string) { locale = Object.hasOwn(messages, value) ? value as Locale : "vi"; },
    success: (key: MessageKey) => show(key, "success"),
    error: (key: MessageKey) => show(key, "error"),
    warning: (key: MessageKey) => show(key, "warning"),
    info: (key: MessageKey) => show(key, "info"),
    toast: (key: MessageKey, kind: Kind = "info") => show(key, kind, true),
    async bookingError(key: BookingErrorKey, diagnostic?: string) {
      if (active) return;
      active = "popup";
      try {
        engine = await load();
        await engine.fire({ ...defaults(), text: `${bookingMessages?.[key] ?? text("error")}${diagnostic ? ` (${diagnostic})` : ""}`, icon: key === "pending" ? "warning" : "error" });
      } finally { active = null; }
    },
    async bookingUnavailable(noPhysicalVehicles = false): Promise<"vehicle" | "dates" | "dismiss"> {
      if (active) return "dismiss";
      active = "popup";
      try {
        engine = await load();
        const result = await engine.fire({ ...defaults(), text: bookingMessages?.inventoryUnavailable ?? text("error"), icon: "warning", showDenyButton: !noPhysicalVehicles, showCancelButton: true, confirmButtonText: bookingMessages?.changeVehicle, denyButtonText: bookingMessages?.changeDates });
        return result.isConfirmed ? "vehicle" : !noPhysicalVehicles && result.isDenied ? "dates" : "dismiss";
      } finally { active = null; }
    },
    async bookingConfirmed(email = ""): Promise<"order" | "browse" | "dismiss"> {
      if (active) return "dismiss";
      active = "popup";
      try {
        engine = await load();
        const escape = (value: string) => value.replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);
        const content = `<div style="text-align:center">${escape(text("bookingSuccessText"))}<br>${escape(text("bookingEmailLabel"))}<br><strong>${escape(email)}</strong></div>`;
        const result = await engine.fire({ ...defaults(), titleText: text("bookingSuccessTitle"), html: content, icon: "success", showCloseButton: true, showDenyButton: true, confirmButtonText: `${icon(faTruckFast).html.join("")} ${text("bookingView")}`, denyButtonText: `${icon(faCartShopping).html.join("")} ${text("bookingContinue")}`, customClass: { popup: "booking-success-popup", actions: "booking-success-actions", confirmButton: "booking-success-view", denyButton: "booking-success-continue" } });
        return result.isConfirmed ? "order" : result.isDenied ? "browse" : "dismiss";
      } finally { active = null; }
    },
    async confirm(options: { message: MessageKey }) {
      if (active) return false;
      active = "popup";
      try {
        engine = await load();
        const result = await engine.fire({ ...defaults(), text: text(options.message), icon: "warning", showCancelButton: true, focusCancel: true, allowOutsideClick: false });
        return result.isConfirmed === true;
      } finally { active = null; }
    },
    async loading(key: MessageKey) {
      if (active) return null;
      active = "loading";
      const token = ++owner;
      try {
        engine = await load();
        void engine.fire({ ...defaults(), text: text(key), allowOutsideClick: false, allowEscapeKey: false, showConfirmButton: false, didOpen: () => engine?.showLoading() })
          .catch(() => { if (active === "loading" && owner === token) active = null; });
        return token;
      } catch (error) { active = null; throw error; }
    },
    closeLoading(token: number) {
      if (active !== "loading" || token !== owner) return;
      engine?.close();
      active = null;
    }
  };
}
