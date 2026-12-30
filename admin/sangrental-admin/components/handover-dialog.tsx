"use client";

import { useEffect, useRef, useState, type ComponentProps } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPlus, faXmark } from "@fortawesome/free-solid-svg-icons";
import Image from "next/image";
import { PrintReceipt } from "@/components/booking-detail";
import { HandoverSignaturePad } from "@/components/handover-signature-pad";
import { apiRequest, ApiError } from "@/services/api-client";
import { NotificationService } from "@/services/notification-service";

type Booking = { id: string; paymentReference: string; customerName: string; modelName: string; licensePlate?: string | null; totalAmount: number; pickupLocation: string; returnLocation: string; pickupUtc: string; returnUtc: string };
type Preview = { contractCode: string; customerName: string; phone: string; email: string | null; pickupLocation: string; returnLocation: string; pickupUtc: string; returnUtc: string; modelName: string; plate: string; colorName: string | null; dailyRate: number; chargeableDays: number; rentalAmount: number; discountAmount: number; deliveryFee: number; totalAmount: number; verifiedAmount: number; companyName: string; companyAddress: string; companyPhone: string; companyEmail: string; companySigningAssetId: string };
type Readiness = { bookingConfirmed: boolean; handedOver: boolean; returned: boolean; vehicleAvailable: boolean; verifiedAmount: number | null; amountDue: number | null; paymentNeedsReview?: boolean; identityImageStored: boolean; licenseImageStored: boolean; signingAssetConfigured: boolean; confirmationEnabled?: boolean; plateAvailable?: boolean; maintenanceConflict?: boolean; previousOverdue?: { orderCode: string; returnUtc: string } | null; canFinalize: boolean; preview: Preview | null; previewHash: string | null };
type Asset = { configured: boolean; asset: { id: string; combined: boolean } | null };
type ReceiptProps = ComponentProps<typeof PrintReceipt>;
type Evidence = { file: File; url: string };

export function HandoverDialog({ booking, onClose, onCompleted }: { booking: Booking; onClose: () => void; onCompleted: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const previewContainer = useRef<HTMLDivElement>(null);
  const [previewScale, setPreviewScale] = useState(1);
  const [readiness, setReadiness] = useState<Readiness | null>(null);
  const [asset, setAsset] = useState<Asset | null>(null);
  const [detail, setDetail] = useState<ReceiptProps["booking"] | null>(null);
  const [settings, setSettings] = useState<ReceiptProps["settings"]>(null);
  const [documents, setDocuments] = useState<ReceiptProps["documents"]>(null);
  const [documentLoadFailed, setDocumentLoadFailed] = useState(false);
  const [uploadingDocument, setUploadingDocument] = useState(false);
  const [signatureRevision, setSignatureRevision] = useState(0);
  const [documentNotice, setDocumentNotice] = useState("");
  const [imageStates, setImageStates] = useState<Record<string, "loaded" | "error">>({});
  const [logoStates, setLogoStates] = useState<Record<string, "loaded" | "error">>({});
  const [error, setError] = useState("");
  const [signature, setSignature] = useState<string | null>(null);
  const [evidence, setEvidence] = useState<Evidence[]>([]);
  const evidenceUrls = useRef(new Set<string>());
  const evidenceInput = useRef<HTMLInputElement>(null);
  const [documentsVerified, setDocumentsVerified] = useState(false);
  const [vehicleDelivered, setVehicleDelivered] = useState(false);
  const [customerAccepted, setCustomerAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const urls = evidenceUrls.current;
    return () => { for (const url of urls) URL.revokeObjectURL(url); urls.clear(); };
  }, []);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    const controller = new AbortController();
    Promise.all([
      apiRequest<Readiness>(`/api/admin/bookings/${encodeURIComponent(booking.id)}/handover-readiness`, { signal: controller.signal }),
      apiRequest<Asset>("/api/admin/handover-signing-assets/current", { signal: controller.signal }),
    ]).then(([conditions, signing]) => { setReadiness(conditions); setAsset(signing); })
      .catch(() => { if (!controller.signal.aborted) setError("Không thể tải điều kiện bàn giao hoặc cấu hình chữ ký."); });
    apiRequest<ReceiptProps["booking"]>(`/api/admin/bookings/${encodeURIComponent(booking.id)}`, { signal: controller.signal })
      .then(setDetail).catch(() => { if (!controller.signal.aborted) setError("Không thể tải mẫu in đơn để xem trước."); });
    apiRequest<NonNullable<ReceiptProps["settings"]>>("/api/site-settings", { signal: controller.signal }).then(setSettings).catch(() => {});
    if (process.env.NEXT_PUBLIC_BOOKING_DOCUMENTS_ENABLED === "true") {
      apiRequest<NonNullable<ReceiptProps["documents"]>>(`/api/admin/bookings/${encodeURIComponent(booking.id)}/documents/`, { signal: controller.signal })
        .then(setDocuments).catch(() => { if (!controller.signal.aborted) setDocumentLoadFailed(true); });
    }
    return () => { controller.abort(); element?.close(); };
  }, [booking.id]);
  useEffect(() => {
    const element = previewContainer.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) setPreviewScale(Math.min(1, entry.contentRect.width / (186 * 96 / 25.4)));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [readiness?.preview, detail]);
  async function uploadDocument(kind: "IdentityDocument" | "DrivingLicense", file: File) {
    if (busy || uploadingDocument || !documents || documentLoadFailed || process.env.NEXT_PUBLIC_BOOKING_DOCUMENT_ADMIN_UPLOAD_ENABLED !== "true" || documents.some(item => item.kind === kind)) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size === 0 || file.size > 10 * 1024 * 1024) {
      setError("Chọn ảnh JPG, PNG hoặc WebP, tối đa 10 MB."); return;
    }
    setUploadingDocument(true); setError(""); setDocumentNotice(""); setSignature(null); setDocumentsVerified(false); setCustomerAccepted(false); setSignatureRevision(value => value + 1);
    try {
      const body = new FormData(); body.append(kind === "IdentityDocument" ? "identity" : "license", file);
      await apiRequest(`/api/admin/bookings/${encodeURIComponent(booking.id)}/documents/`, { method: "POST", body });
      const [updatedDocuments, updatedReadiness] = await Promise.all([
        apiRequest<NonNullable<ReceiptProps["documents"]>>(`/api/admin/bookings/${encodeURIComponent(booking.id)}/documents/`),
        apiRequest<Readiness>(`/api/admin/bookings/${encodeURIComponent(booking.id)}/handover-readiness`),
      ]);
      setDocuments(updatedDocuments); setReadiness(updatedReadiness);
      if (!updatedDocuments.some(item => item.kind === kind)) throw new Error("Document not available");
      setDocumentNotice("Đã lưu ảnh. Vui lòng kiểm tra giấy tờ, xem lại biên bản và ký lại.");
    } catch (failure) {
      setError(failure instanceof ApiError && failure.status === 409 ? "Giấy tờ đã tồn tại hoặc đơn không còn cho phép tải ảnh. Hãy đóng và mở lại để kiểm tra." : "Chưa xác minh được ảnh giấy tờ. Hãy đóng và mở lại để kiểm tra trước khi thử lại.");
      setDocumentLoadFailed(true);
    } finally { setUploadingDocument(false); }
  }
  async function confirmBalance() {
    if (!readiness || readiness.amountDue === null || readiness.amountDue <= 0 || busy || uploadingDocument) return;
    if (!await NotificationService.confirm(`Xác nhận đã nhận ${new Intl.NumberFormat("vi-VN").format(readiness.amountDue)} ₫ còn lại của đơn ${booking.paymentReference}?`, dialog.current ?? undefined)) return;
    setBusy(true); setError("");
    try {
      await apiRequest(`/api/admin/bookings/${encodeURIComponent(booking.id)}/confirm-handover-balance`, { method: "POST" });
      const updated = await apiRequest<Readiness>(`/api/admin/bookings/${encodeURIComponent(booking.id)}/handover-readiness`);
      if (updated.previewHash !== readiness.previewHash) setCustomerAccepted(false);
      setReadiness(updated);
      await NotificationService.success("Đã ghi nhận khoản tiền còn lại. Vui lòng kiểm tra lại biên bản cập nhật.", dialog.current ?? undefined);
    } catch { setError("Chưa xác minh được khoản thu. Vui lòng mở lại đơn để kiểm tra trước khi thử lại."); }
    finally { setBusy(false); }
  }
  async function confirmHandover() {
    if (uploadingDocument || !signature || !evidence.length || !readiness?.preview || !readiness.previewHash || !readiness.canFinalize || !documentsVerified || !vehicleDelivered || !customerAccepted || busy) return;
    setBusy(true); setError("");
    try {
      const vehicleEvidence = await Promise.all(evidence.map(async ({ file }) => {
        const data = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Invalid file")); reader.onerror = () => reject(new Error("Read failed")); reader.readAsDataURL(file); });
        return { kind: file.type.startsWith("video/") ? "video" : "image", dataBase64: data.split(",")[1] };
      }));
      await apiRequest(`/api/admin/bookings/${encodeURIComponent(booking.id)}/handover`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ contractCode: readiness.preview.contractCode, previewHash: readiness.previewHash, signatureBase64: signature.split(",")[1], vehicleEvidence, documentsVerified, vehicleDelivered, customerAccepted }) });
      onCompleted();
      await NotificationService.success("Đã ghi nhận bàn giao và lưu biên bản.");
    } catch { setError("Chưa xác minh được kết quả bàn giao. Kiểm tra trạng thái đơn trước khi thử lại; nếu biên bản đã thay đổi, hãy đóng và mở lại để khách xem và ký lại."); }
    finally { setBusy(false); }
  }
  return <dialog ref={dialog} onCancel={event => { event.preventDefault(); onClose(); }} aria-labelledby="handover-title" className="m-auto max-h-[90vh] w-[min(94vw,760px)] rounded-xl bg-white p-0 text-slate-900 shadow-xl backdrop:bg-black/50">
    <div className="space-y-5 p-3 sm:p-4">
      <div className="flex items-start justify-between gap-4"><h2 id="handover-title" className="text-xl font-bold">Biên bản bàn giao xe</h2><button type="button" onClick={onClose} aria-label="Đóng" className="flex h-9 w-9 items-center justify-center rounded-full text-slate-700 transition-colors hover:bg-red-600 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-600"><FontAwesomeIcon icon={faXmark} aria-hidden="true" /></button></div>
      <p className="text-sm">Mã hợp đồng / mã đơn: <strong>{booking.paymentReference}</strong></p>
      {readiness?.preview && detail && <div ref={previewContainer} className="handover-preview">
        <div className="booking-print mx-auto w-[186mm] bg-white" style={{ zoom: previewScale }}>
          <PrintReceipt booking={{ ...detail, paymentReference: readiness.preview.contractCode, customerName: readiness.preview.customerName, phone: readiness.preview.phone, email: readiness.preview.email, modelName: readiness.preview.modelName, licensePlate: readiness.preview.plate, colorName: readiness.preview.colorName, pickupUtc: readiness.preview.pickupUtc, returnUtc: readiness.preview.returnUtc, pickupLocation: readiness.preview.pickupLocation, returnLocation: readiness.preview.returnLocation, dailyRate: readiness.preview.dailyRate, chargeableDays: readiness.preview.chargeableDays, rentalAmount: readiness.preview.rentalAmount, discountAmount: readiness.preview.discountAmount, deliveryFee: readiness.preview.deliveryFee, totalAmount: readiness.preview.totalAmount }}
            settings={{ ...settings, companyName: readiness.preview.companyName, displayAddress: readiness.preview.companyAddress, hotline: readiness.preview.companyPhone, email: readiness.preview.companyEmail }} paid={readiness.preview.verifiedAmount}
            documents={documents} imageStates={imageStates} onImageState={(id, state) => setImageStates(current => current[id] === state ? current : { ...current, [id]: state })} documentLoadFailed={documentLoadFailed}
            logoFailed={!!settings?.logoUrl && logoStates[settings.logoUrl] === "error"} onLogoState={(url, state) => setLogoStates(current => current[url] === state ? current : { ...current, [url]: state })}
            signingAsset={asset?.asset?.id === readiness.preview.companySigningAssetId ? asset.asset : null} onSigningImageState={() => {}} missingDocumentControl={process.env.NEXT_PUBLIC_BOOKING_DOCUMENT_ADMIN_UPLOAD_ENABLED === "true" ? (kind, label) => <span className="handover-document-controls"><label className="handover-document-action">{uploadingDocument ? "Đang tải ảnh…" : `Tải ảnh ${label}`}<input type="file" aria-label={`Tải ảnh ${label}`} accept="image/jpeg,image/png,image/webp" disabled={busy || uploadingDocument} onChange={event => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ""; if (file) void uploadDocument(kind, file); }} /></label><label className="handover-document-action">Chụp ảnh<input type="file" aria-label={`Chụp ảnh ${label}`} accept="image/jpeg,image/png,image/webp" capture="environment" disabled={busy || uploadingDocument} onChange={event => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ""; if (file) void uploadDocument(kind, file); }} /></label></span> : undefined} customerSignature={<HandoverSignaturePad key={signatureRevision} label="Chữ ký khách hàng" onChange={setSignature} disabled={busy || uploadingDocument} compact />} />
        </div>
      </div>}
      {documentNotice && <p role="status" className="text-sm text-emerald-700">{documentNotice}</p>}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {!readiness && !error && <p role="status" className="text-sm">Đang kiểm tra điều kiện...</p>}
      {readiness?.previousOverdue && <p role="alert" className="rounded-lg border border-orange-300 bg-orange-50 p-3 text-sm text-orange-900">Xe được phân bổ cho đơn trước <strong>{readiness.previousOverdue.orderCode}</strong> đã quá hạn trả và chưa được ghi nhận trả xe. Vui lòng kiểm tra đơn trước và xử lý thu hồi xe trước khi bàn giao.</p>}
      {readiness && !readiness.canFinalize && <div role="status" className="space-y-1 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
        <p className="font-semibold">Chưa thể xác nhận bàn giao:</p>
        {readiness.handedOver ? <p>Đơn đã được ghi nhận bàn giao.</p> : readiness.returned ? <p>Đơn đã được ghi nhận trả xe.</p> : !readiness.bookingConfirmed && <p>Đơn chưa ở trạng thái đã xác nhận.</p>}
        {!readiness.vehicleAvailable && <p>Xe được phân bổ chưa sẵn sàng hoặc có lịch bảo trì trùng. Vui lòng kiểm tra tình trạng xe và lịch bảo trì.</p>}
        {readiness.confirmationEnabled === false && <p>Chức năng xác nhận bàn giao chưa được bật.</p>}
        {readiness.plateAvailable === false && <p>Xe chưa có biển số hợp lệ.</p>}
        {!readiness.signingAssetConfigured && <p>Chưa cấu hình chữ ký công ty.</p>}
        {readiness.paymentNeedsReview && <p>Thanh toán cần được đối soát.</p>}
        {readiness.amountDue !== null && readiness.amountDue > 0 && <p>Đơn chưa được ghi nhận đủ tiền thuê.</p>}
        {!readiness.preview && readiness.signingAssetConfigured && readiness.plateAvailable !== false && !readiness.paymentNeedsReview && <p>Chưa tạo được biên bản xem trước. Vui lòng kiểm tra thông tin đơn và xe.</p>}
        {readiness.confirmationEnabled === undefined && readiness.vehicleAvailable && readiness.bookingConfirmed && readiness.signingAssetConfigured && readiness.preview && readiness.amountDue === 0 && <p>Không xác định được điều kiện còn thiếu. Vui lòng kiểm tra cấu hình API.</p>}
      </div>}
      {readiness?.paymentNeedsReview && <p role="alert" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Khoản duyệt tay cũ cần được đối soát trước khi ghi nhận số còn lại và bàn giao.</p>}
      {readiness && readiness.amountDue !== null && readiness.amountDue > 0 && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"><p>Cần thu thêm: <strong>{new Intl.NumberFormat("vi-VN").format(readiness.amountDue)} ₫</strong></p><button type="button" disabled={busy || uploadingDocument} onClick={() => void confirmBalance()} className="mt-2 rounded-lg border border-red-400 bg-white px-4 py-2 font-semibold disabled:opacity-50">Xác nhận đã nhận tiền còn lại</button></div>}

      <section className="space-y-2" aria-label="Ảnh và video tình trạng xe khi bàn giao">
        <h3 className="text-sm font-semibold">Ảnh và video tình trạng xe khi bàn giao</h3>
        <div className="flex flex-wrap gap-3 rounded-lg border border-slate-200 p-3">
          {evidence.map(({ file, url }, index) => <div key={url} className="relative h-24 w-24 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
            {file.type.startsWith("video/") ? <video src={url} muted playsInline preload="metadata" className="h-full w-full object-cover" aria-label={`Video ${index + 1}`} /> : <Image src={url} alt={`Ảnh tình trạng xe ${index + 1}`} fill unoptimized sizes="96px" className="object-cover" />}
            <button type="button" disabled={busy} aria-label={`Xóa tệp ${index + 1}`} onClick={() => { URL.revokeObjectURL(url); evidenceUrls.current.delete(url); setEvidence(current => current.filter(item => item.url !== url)); }} className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-slate-900/80 text-white hover:bg-red-600"><FontAwesomeIcon icon={faXmark} aria-hidden="true" /></button>
          </div>)}
          {evidence.length < 5 && <button type="button" disabled={busy} onClick={() => evidenceInput.current?.click()} aria-label="Thêm ảnh hoặc video" className="flex h-24 w-24 items-center justify-center rounded-lg border border-dashed border-slate-400 text-xl text-slate-500 hover:border-primary hover:text-primary disabled:opacity-50"><FontAwesomeIcon icon={faPlus} aria-hidden="true" /></button>}
        </div>
        <input ref={evidenceInput} type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" multiple disabled={busy} className="sr-only" onChange={event => {
          const files = Array.from(event.currentTarget.files ?? []); event.currentTarget.value = "";
          const supported = ["image/jpeg", "image/png", "image/webp", "video/mp4", "video/webm"];
          if (files.some(file => !supported.includes(file.type) || file.size === 0) || evidence.length + files.length > 5 || evidence.reduce((sum, item) => sum + item.file.size, 0) + files.reduce((sum, file) => sum + file.size, 0) > 12 * 1024 * 1024 || files.some(file => file.type.startsWith("image/") && file.size > 10 * 1024 * 1024)) { setError("Chọn tối đa 5 ảnh JPG, PNG, WebP hoặc video MP4, WebM; tổng dung lượng tối đa 12 MB, mỗi ảnh tối đa 10 MB."); return; }
          setError("");
          const added = files.map(file => { const url = URL.createObjectURL(file); evidenceUrls.current.add(url); return { file, url }; });
          setEvidence(current => [...current, ...added]);
        }} />
        <p className="text-xs text-slate-500">Tối đa 5 tệp, tổng dung lượng 12 MB.</p>
      </section>
      <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={documentsVerified} disabled={busy} onChange={event => setDocumentsVerified(event.target.checked)} />Đã kiểm tra giấy tờ hợp lệ trực tiếp.</label>
      <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={vehicleDelivered} disabled={busy} onChange={event => setVehicleDelivered(event.target.checked)} />Đã giao xe thực tế cho khách.</label>
      <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={customerAccepted} disabled={busy} onChange={event => setCustomerAccepted(event.target.checked)} />Khách đã xem và đồng ý nội dung biên bản trên.</label>
      <button type="button" onClick={() => void confirmHandover()} disabled={busy || uploadingDocument || !readiness?.canFinalize || !detail || !signature || !evidence.length || !documentsVerified || !vehicleDelivered || !customerAccepted || asset?.asset?.id !== readiness.preview?.companySigningAssetId} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Đang xác nhận..." : "Xác nhận bàn giao"}</button>
    </div>
  </dialog>;
}
