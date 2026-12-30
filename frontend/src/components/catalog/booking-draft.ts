import type { BookingDocumentFiles } from "./booking-document-fields";

// Kept only in the current browser tab's memory; identity data and files are not persisted.
export type BookingDraft = {
  pickup: string; dropoff: string; pickupLocation: string; returnLocation: string;
  customerName: string; identityNumber: string; email: string; phone: string; customerNote: string;
  paymentChoice: string; voucherCodes: string[]; files: BookingDocumentFiles;
  vatRequested: boolean; vat: { companyName: string; taxCode: string; email: string; address: string };
};
let draft: BookingDraft | null = null;
export function saveBookingDraft(value: BookingDraft) { draft = value; }
export function takeBookingDraft() { const value = draft; draft = null; return value; }
