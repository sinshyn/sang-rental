"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { HandoverSignaturePad } from "@/components/handover-signature-pad";
import { apiRequest } from "@/services/api-client";

type Booking = { id: string; paymentReference: string; customerName: string; modelName: string; licensePlate?: string | null; totalAmount: number; pickupLocation: string; returnLocation: string; pickupUtc: string; returnUtc: string };
type Readiness = { bookingConfirmed: boolean; handedOver: boolean; returned: boolean; vehicleAvailable: boolean; verifiedAmount: number; amountDue: number; identityImageStored: boolean; licenseImageStored: boolean; signingAssetConfigured: boolean; canFinalize: boolean };
type Asset = { configured: boolean; asset: { id: string; combined: boolean } | null };
const money = (value: number) => new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(value);
const date = (value: string) => new Date(value.endsWith("Z") ? value : `${value}Z`).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });

export function HandoverDialog({ booking, onClose }: { booking: Booking; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [readiness, setReadiness] = useState<Readiness | null>(null);
  const [asset, setAsset] = useState<Asset | null>(null);
  const [error, setError] = useState("");
  const [signature, setSignature] = useState<string | null>(null);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    const controller = new AbortController();
    Promise.all([
      apiRequest<Readiness>(`/api/admin/bookings/${encodeURIComponent(booking.id)}/handover-readiness`, { signal: controller.signal }),
      apiRequest<Asset>("/api/admin/handover-signing-assets/current", { signal: controller.signal }),
    ]).then(([conditions, signing]) => { setReadiness(conditions); setAsset(signing); })
      .catch(() => { if (!controller.signal.aborted) setError("Không thể tải điều kiện bàn giao hoặc cấu hình chữ ký."); });
    return () => { controller.abort(); element?.close(); };
  }, [booking.id]);
  return <dialog ref={dialog} onCancel={event => { event.preventDefault(); onClose(); }} aria-labelledby="handover-title" className="m-auto max-h-[90vh] w-[min(94vw,760px)] rounded-xl bg-white p-0 text-slate-900 shadow-xl backdrop:bg-black/50">
    <div className="space-y-5 p-5 sm:p-7">
      <div className="flex items-start justify-between gap-4"><h2 id="handover-title" className="text-xl font-bold">Biên bản bàn giao xe</h2><button type="button" onClick={onClose} className="rounded px-2 py-1 text-sm underline">Đóng</button></div>
      <p className="text-sm">Mã đơn: <strong>{booking.paymentReference}</strong></p>
      <section className="rounded-lg border p-4 text-sm"><h3 className="mb-2 font-semibold">Thông tin thuê xe</h3><p>Khách hàng: {booking.customerName}</p><p>Xe: {booking.modelName} — {booking.licensePlate || "Chưa có biển số"}</p><p>Nhận: {date(booking.pickupUtc)} — {booking.pickupLocation}</p><p>Trả: {date(booking.returnUtc)} — {booking.returnLocation}</p><p>Tổng tiền: {money(booking.totalAmount)}</p></section>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {readiness ? <section className="space-y-1 rounded-lg border p-4 text-sm"><h3 className="font-semibold">Kiểm tra trước bàn giao</h3><p>Đơn đủ trạng thái: {readiness.bookingConfirmed ? "Có" : "Không"}</p><p>Xe sẵn sàng: {readiness.vehicleAvailable ? "Có" : "Không"}</p><p>Đã nhận: {money(readiness.verifiedAmount)}; còn lại: {money(readiness.amountDue)}</p><p>Ảnh giấy tờ: {readiness.identityImageStored ? "Đã lưu CCCD/CMND" : "Chưa lưu CCCD/CMND"}; {readiness.licenseImageStored ? "đã lưu GPLX" : "chưa lưu GPLX"}. Cần kiểm tra tính hợp lệ trực tiếp.</p><p>Chữ ký và dấu công ty: {readiness.signingAssetConfigured ? "Đã cấu hình" : "Chưa cấu hình"}</p></section> : !error && <p role="status" className="text-sm">Đang kiểm tra điều kiện...</p>}
      {asset?.configured && asset.asset && <section className="space-y-2"><h3 className="text-sm font-semibold">Chữ ký và dấu công ty</h3><div className="flex gap-4">{(asset.asset.combined ? ["signature"] : ["signature", "seal"]).map(kind => <Image key={kind} src={`/api/admin/handover-signing-assets/${encodeURIComponent(asset.asset!.id)}/${kind}`} alt={asset.asset!.combined ? "Chữ ký và dấu công ty" : kind === "signature" ? "Chữ ký công ty" : "Dấu công ty"} width={180} height={100} unoptimized className="h-24 w-auto max-w-[45%] object-contain" />)}</div></section>}
      <HandoverSignaturePad label="Chữ ký khách hàng" onChange={setSignature} />
      <p className="text-sm text-amber-800" role="status">Chưa thể xác nhận bàn giao: hệ thống chưa hoàn tất lưu biên bản, xác nhận tiền còn lại và bằng chứng tình trạng xe. {signature ? "Chữ ký hiện chưa được lưu." : ""}</p>
      <button type="button" disabled className="rounded-lg bg-slate-300 px-4 py-2 text-sm font-semibold text-slate-700">Xác nhận bàn giao</button>
    </div>
  </dialog>;
}
