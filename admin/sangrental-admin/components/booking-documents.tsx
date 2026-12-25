"use client";

import { useState } from "react";
import { apiRequest } from "@/services/api-client";

type Document = { id: string; kind: "IdentityDocument" | "DrivingLicense" };
const kindLabel: Record<Document["kind"], string> = {
  IdentityDocument: "Ảnh CCCD",
  DrivingLicense: "Giấy phép lái xe",
};

export function BookingDocuments({ bookingId }: { bookingId: string }) {
  const [documents, setDocuments] = useState<Document[] | null>(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);
  async function load() {
    setLoading(true);
    setError(false);
    try { setDocuments(await apiRequest<Document[]>(`/api/admin/bookings/${encodeURIComponent(bookingId)}/documents/`)); }
    catch { setError(true); }
    finally { setLoading(false); }
  }
  return <div className="mt-2 text-xs">
    <button type="button" onClick={() => void load()} disabled={loading} className="text-primary underline underline-offset-2 disabled:opacity-50">{loading ? "Đang tải giấy tờ…" : "Xem giấy tờ"}</button>
    {error && <p role="alert" className="mt-1 text-destructive">Không thể tải giấy tờ.</p>}
    {documents && (documents.length === 0 ? <p className="mt-1 text-muted-foreground">Chưa có giấy tờ.</p> : <ul className="mt-1 space-y-1">{documents.map(document => <li key={document.id}><a href={`/api/admin/bookings/${encodeURIComponent(bookingId)}/documents/${encodeURIComponent(document.id)}`} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">{kindLabel[document.kind]}</a></li>)}</ul>)}
  </div>;
}
