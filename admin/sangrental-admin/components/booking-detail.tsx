"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft, faPrint, faMotorcycle, faCamera, faLocationDot, faFlag, faPhone, faEnvelope, faClock, faCheck, faHouse, faCreditCard, faCommentDots, faClockRotateLeft, faIdCard, faImage } from "@fortawesome/free-solid-svg-icons";
import { apiRequest, ApiError } from "@/services/api-client";
import { NotificationService } from "@/services/notification-service";
import { returnConfirmation } from "@/lib/booking-return";
import "./booking-detail-print.css";

type Booking = { id: string; customerName: string; phone: string; email: string | null; customerNote?: string | null; vatCompanyName?: string | null; vatTaxCode?: string | null; vatEmail?: string | null; vatAddress?: string | null; dateOfBirth: string | null; modelName: string; modelId?: string; modelImageId?: string | null; colorName?: string | null; licensePlate?: string | null; pickupLocation: string; returnLocation: string; pickupUtc: string; returnUtc: string; createdAtUtc: string; expiresAtUtc: string; status: string; returned: boolean; handedOver?: boolean; paidAtUtc?: string | null; handedOverAtUtc?: string | null; returnedAtUtc?: string | null; dailyRate: number; chargeableDays: number; rentalAmount: number; discountAmount: number; deliveryFee: number; totalAmount: number; dueNow: number; dueAtPickup: number; paymentChoice: string; paymentReference: string; verifiedOnlineAmount?: number; manuallyPaid?: boolean; manualDueNowRecorded?: boolean; balancePaid?: boolean };
type Document = { id: string; kind: "IdentityDocument" | "DrivingLicense" };
type PrintSettings = { companyName?: string | null; logoUrl?: string | null; displayAddress?: string | null; address?: string | null; hotline?: string | null; email?: string | null };
type SigningAsset = { id: string; combined: boolean };
type HandoverEvidence = { mediaType: string; data: string };
const labels: Record<string, string> = { Held: "Chờ thanh toán", Confirmed: "Đã xác nhận", Expired: "Đã hủy", Cancelled: "Đã hủy" };
const date = (value: string) => new Date(value.endsWith("Z") ? value : `${value}Z`).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
const routeDate = (value: string) => {
  const instant = new Date(value.endsWith("Z") ? value : `${value}Z`);
  return <>{instant.toLocaleTimeString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}<br />{instant.toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}</>;
};
const money = (value: number) => new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(value);

export function PrintReceipt({ booking, settings, paid, documents, imageStates, onImageState, documentLoadFailed, logoFailed, onLogoState, signingAsset, onSigningImageState, customerSignature, missingDocumentControl }: { booking: Booking; settings: PrintSettings | null; paid: number | undefined; documents: Document[] | null; imageStates: Record<string, "loaded" | "error">; onImageState: (id: string, state: "loaded" | "error") => void; documentLoadFailed: boolean; logoFailed: boolean; onLogoState: (url: string, state: "loaded" | "error") => void; signingAsset: SigningAsset | null; onSigningImageState: (kind: string, state: "loaded" | "error") => void; customerSignature?: ReactNode; missingDocumentControl?: (kind: Document["kind"], label: string) => ReactNode }) {
  const company = settings?.companyName?.trim() || "SangRental";
  const logo = settings?.logoUrl && !logoFailed ? settings.logoUrl : "/sangrental-icon.svg";
  const contact = [settings?.displayAddress || settings?.address, settings?.hotline ? `Hotline: ${settings.hotline}` : null, settings?.email ? `Email: ${settings.email}` : null].filter(Boolean);
  return <article className="print-receipt" aria-label="Bản in đơn thuê xe">
    <header className="print-receipt-header">
      <div className="print-brand"><span className="print-brand-icon"><Image src={logo} alt="" width={56} height={56} unoptimized loading="eager" onLoad={() => onLogoState(logo, "loaded")} onError={() => onLogoState(logo, "error")} /></span><div><strong>{company}</strong><small>DỊCH VỤ CHO THUÊ XE</small></div></div>
      <div className="print-reference"><h1>BIÊN NHẬN &amp; HỢP ĐỒNG THUÊ XE</h1><p>Mã đơn: #{booking.paymentReference}</p></div>
    </header>
    <p className="print-created">Ngày lập: {date(booking.createdAtUtc)}</p>
    <section className="print-box"><h2>THÔNG TIN KHÁCH HÀNG</h2><dl><div><dt>Khách hàng:</dt><dd>{booking.customerName}</dd></div><div><dt>Số điện thoại:</dt><dd>{booking.phone}</dd></div><div><dt>Email:</dt><dd>{booking.email || "—"}</dd></div></dl></section>
    <section className="print-box"><h2>THÔNG TIN XE &amp; LỊCH TRÌNH THUÊ</h2><dl><div><dt>Xe thuê:</dt><dd>{booking.modelName}</dd></div><div><dt>Biển số:</dt><dd>{booking.licensePlate === undefined ? "Chưa tải được" : booking.licensePlate || "Chưa có biển số"}</dd></div><div><dt>Màu xe:</dt><dd>{booking.colorName || "Chưa cập nhật"}</dd></div><div><dt>Nhận xe:</dt><dd>{date(booking.pickupUtc)} - {booking.pickupLocation}</dd></div><div><dt>Trả xe:</dt><dd>{date(booking.returnUtc)} - {booking.returnLocation}</dd></div></dl></section>
    <section className="print-payment"><h2>CHI TIẾT THANH TOÁN</h2><table><thead><tr><th>Nội dung</th><th>Đơn giá / Ngày</th><th>Số ngày</th><th>Thành tiền</th></tr></thead><tbody><tr><td>Tiền thuê xe ({booking.modelName})</td><td>{money(booking.dailyRate)}</td><td>{booking.chargeableDays} ngày</td><td>{money(booking.rentalAmount)}</td></tr><tr><td>Giảm giá ưu đãi</td><td>–</td><td>–</td><td>{booking.discountAmount > 0 ? "−" : ""}{money(booking.discountAmount)}</td></tr><tr><td>Phí giao xe</td><td>–</td><td>–</td><td>{money(booking.deliveryFee)}</td></tr></tbody></table><div className="print-totals"><strong>Tổng cộng: {money(booking.totalAmount)}</strong><strong>Đã nhận: {paid === undefined ? booking.manuallyPaid ? "Cần đối soát" : "Chưa tải được" : money(paid)}</strong><strong>Còn lại: {paid === undefined ? "Chưa xác định" : money(Math.max(0, booking.totalAmount - paid))}</strong></div></section>
    <section className="print-documents">{([ ["IdentityDocument", "Ảnh CCCD / CMND", "CCCD", faCamera], ["DrivingLicense", "Ảnh Giấy phép lái xe (GPLX)", "GPLX", faIdCard] ] as const).map(([kind, label, shortLabel, icon]) => {
      const document = documents?.find(item => item.kind === kind);
      return <div key={kind}><strong>{label}</strong>{document && imageStates[document.id] !== "error" ? <div className="print-document-photo"><Image src={`/api/admin/bookings/${encodeURIComponent(booking.id)}/documents/${encodeURIComponent(document.id)}`} alt={label} width={800} height={500} unoptimized loading="eager" onLoad={() => onImageState(document.id, "loaded")} onError={() => onImageState(document.id, "error")} /></div> : <div className="print-document-placeholder"><FontAwesomeIcon icon={icon} aria-hidden="true" />{!document && !documentLoadFailed && documents && missingDocumentControl ? missingDocumentControl(kind, shortLabel) : <span>{document || documentLoadFailed ? `[ Không tải được ảnh ${shortLabel} ]` : `[ Đính kèm / photocopy ${shortLabel} tại đây ]`}</span>}</div>}</div>;
    })}</section>
    <section className="print-signatures"><h2>CHỮ KÝ XÁC NHẬN</h2><div><div><strong>Bên cho thuê</strong><span>Ký và ghi rõ họ tên</span><div className="print-signature-space">{signingAsset && (signingAsset.combined ? ["signature"] : ["signature", "seal"]).map(kind => <Image key={kind} src={`/api/admin/handover-signing-assets/${encodeURIComponent(signingAsset.id)}/${kind}`} alt={kind === "seal" ? "Dấu mộc công ty" : "Chữ ký và dấu mộc công ty"} width={300} height={140} unoptimized loading="eager" onLoad={() => onSigningImageState(kind, "loaded")} onError={() => onSigningImageState(kind, "error")} />)}</div><strong>{company}</strong></div><div><strong>Bên thuê xe</strong><span>Ký và ghi rõ họ tên</span><div className="print-signature-space">{customerSignature}</div><strong>{booking.customerName}</strong></div></div></section>
    <footer className="print-footer">{[company, ...contact].join(" • ")}</footer>
  </article>;
}

export function BookingDetail({ id, isAdmin }: { id: string; isAdmin: boolean }) {
  const [booking, setBooking] = useState<Booking | null>(null);
  const [documents, setDocuments] = useState<Document[] | null>(null);
  const [printSettings, setPrintSettings] = useState<PrintSettings | null>(null);
  const [printSettingsLoading, setPrintSettingsLoading] = useState(true);
  const [printLogoStates, setPrintLogoStates] = useState<Record<string, "loaded" | "error">>({});
  const [printImageStates, setPrintImageStates] = useState<Record<string, "loaded" | "error">>({});
  const [signingAsset, setSigningAsset] = useState<SigningAsset | null>(null);
  const [signingLoading, setSigningLoading] = useState(isAdmin);
  const [signingError, setSigningError] = useState(false);
  const [signingImageStates, setSigningImageStates] = useState<Record<string, "loaded" | "error">>({});
  const [customerSignature, setCustomerSignature] = useState<string | null>(null);
  const [signatureBookingId, setSignatureBookingId] = useState<string | null>(null);
  const [customerSignatureState, setCustomerSignatureState] = useState<"loading" | "absent" | "image-loading" | "loaded" | "error">("absent");
  const [handoverEvidence, setHandoverEvidence] = useState<{ bookingId: string; items: HandoverEvidence[] } | null>(null);
  const [handoverEvidenceError, setHandoverEvidenceError] = useState(false);
  const [error, setError] = useState("");
  const [documentError, setDocumentError] = useState("");
  const [busy, setBusy] = useState(false);
  async function reconcileManualPayment(amount: number) {
    if (!booking || busy) return;
    if (!await NotificationService.confirm(`Chỉ xác nhận sau khi đối chiếu chứng từ. Đã thực nhận ${money(amount)} cho đơn ${booking.paymentReference}?`)) return;
    setBusy(true);
    try {
      await apiRequest(`/api/admin/bookings/${encodeURIComponent(id)}/reconcile-manual-payment`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ verifiedAmount: amount }) });
      setBooking(await apiRequest<Booking>(`/api/admin/bookings/${encodeURIComponent(id)}`));
      await NotificationService.success("Đã ghi nhận kết quả đối soát.");
    } catch { await NotificationService.error("Không thể đối soát. Vui lòng tải lại và kiểm tra đơn trước khi thử lại."); }
    finally { setBusy(false); }
  }
  const [detailTab, setDetailTab] = useState<"note" | "history">("note");
  const [uploading, setUploading] = useState(false);
  const documentsEnabled = isAdmin && process.env.NEXT_PUBLIC_BOOKING_DOCUMENTS_ENABLED === "true";
  const uploadEnabled = process.env.NEXT_PUBLIC_BOOKING_DOCUMENT_ADMIN_UPLOAD_ENABLED === "true";
  useEffect(() => { const controller = new AbortController(); apiRequest<PrintSettings>("/api/site-settings", { signal: controller.signal }).then(setPrintSettings).catch(() => {}).finally(() => { if (!controller.signal.aborted) setPrintSettingsLoading(false); }); return () => controller.abort(); }, []);
  useEffect(() => { if (!isAdmin) return; const controller = new AbortController(); apiRequest<{ asset: SigningAsset | null }>("/api/admin/handover-signing-assets/current", { signal: controller.signal }).then(data => setSigningAsset(data.asset)).catch(() => { if (!controller.signal.aborted) setSigningError(true); }).finally(() => { if (!controller.signal.aborted) setSigningLoading(false); }); return () => controller.abort(); }, [isAdmin]);
  useEffect(() => {
    if (!isAdmin || !booking?.handedOver) return;
    const controller = new AbortController();
    let objectUrl: string | null = null;
    fetch(`/api/admin/bookings/${encodeURIComponent(id)}/handover/signature`, { credentials: "same-origin", cache: "no-store", signal: controller.signal })
      .then(async response => {
        if (!response.ok || !response.headers.get("content-type")?.toLowerCase().startsWith("image/png")) throw new Error("Signature unavailable");
        const blob = await response.blob();
        if (controller.signal.aborted) return;
        if (!blob.size) throw new Error("Empty signature");
        objectUrl = URL.createObjectURL(blob);
        setCustomerSignatureState("image-loading");
        setSignatureBookingId(id);
        setCustomerSignature(objectUrl);
      }).catch(() => { if (!controller.signal.aborted) setCustomerSignatureState("error"); });
    return () => { controller.abort(); if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [id, isAdmin, booking?.handedOver]);
  useEffect(() => {
    if (!isAdmin || !booking?.handedOver) return;
    const controller = new AbortController();
    apiRequest<{ vehicleEvidence?: HandoverEvidence[] }>(`/api/admin/bookings/${encodeURIComponent(id)}/handover/receipt`, { signal: controller.signal })
      .then(receipt => {
        const items = receipt.vehicleEvidence ?? [];
        if (!Array.isArray(items) || items.some(item => !item || !["image/jpeg", "image/png", "image/webp", "video/mp4", "video/webm"].includes(item.mediaType) || typeof item.data !== "string" || !/^[A-Za-z0-9+/]+={0,2}$/.test(item.data))) throw new Error("Invalid evidence");
        setHandoverEvidence({ bookingId: id, items });
        setHandoverEvidenceError(false);
      }).catch(() => { if (!controller.signal.aborted) setHandoverEvidenceError(true); });
    return () => controller.abort();
  }, [id, isAdmin, booking?.handedOver]);
  useEffect(() => { let active = true; apiRequest<Booking>(`/api/admin/bookings/${encodeURIComponent(id)}`).then(value => { if (active) setBooking(value); }).catch(failure => { if (active) setError(failure instanceof ApiError && failure.status === 404 ? "Không tìm thấy đơn hoặc API đang dùng phiên bản cũ. Hãy khởi động lại backend và thử lại." : failure instanceof ApiError && (failure.status === 401 || failure.status === 403) ? "Phiên đăng nhập đã hết hạn hoặc tài khoản không có quyền xem đơn." : "Không thể tải đơn đặt xe. Vui lòng thử lại hoặc kiểm tra kết nối backend."); }); return () => { active = false; }; }, [id]);
  useEffect(() => {
    if (booking?.id !== id) return;
    void apiRequest(`/api/admin/bookings/${encodeURIComponent(id)}/viewed`, { method: "POST" })
      .then(() => window.dispatchEvent(new Event("sangrental:orders-viewed")))
      .catch(() => {});
  }, [booking?.id, id]);
  useEffect(() => { if (!documentsEnabled) return; let active = true; apiRequest<Document[]>(`/api/admin/bookings/${encodeURIComponent(id)}/documents/`).then(value => { if (active) setDocuments(value); }).catch(() => { if (active) setDocumentError("Không thể tải giấy tờ."); }); return () => { active = false; }; }, [id, documentsEnabled]);
  async function uploadDocument(kind: "identity" | "license", file: File) {
    if (uploading || !uploadEnabled) return;
    if (file.size === 0 || file.size > 10 * 1024 * 1024) { setDocumentError("Chọn ảnh JPG, PNG hoặc WebP, tối đa 10 MB."); return; }
    setUploading(true); setDocumentError("");
    try {
      const body = new FormData(); body.append(kind, file);
      await apiRequest(`/api/admin/bookings/${encodeURIComponent(id)}/documents/`, { method: "POST", body });
      setDocuments(await apiRequest<Document[]>(`/api/admin/bookings/${encodeURIComponent(id)}/documents/`));
      await NotificationService.success("Đã tải ảnh giấy tờ.");
    } catch (failure) { setDocumentError(failure instanceof ApiError && failure.status === 409 ? "Giấy tờ đã tồn tại hoặc đơn không còn cho phép tải ảnh. Hãy tải lại trang để kiểm tra." : "Không thể tải ảnh. Hãy kiểm tra trạng thái đơn và thử lại."); }
    finally { setUploading(false); }
  }
  async function confirmPayment() {
    if (!booking || busy) return;
    setBusy(true);
    try {
      if (!await NotificationService.confirm(`Xác nhận đã nhận đủ ${money(booking.totalAmount)} cho đơn này?`)) return;
      await apiRequest(`/api/admin/bookings/${encodeURIComponent(id)}/confirm-payment`, { method: "POST" });
      setBooking(await apiRequest<Booking>(`/api/admin/bookings/${encodeURIComponent(id)}`));
      await NotificationService.success("Đã ghi nhận thanh toán.");
    } catch (failure) { await NotificationService.error(failure instanceof ApiError && failure.status === 409 ? "Đơn đã hết hạn hoặc xe không còn khả dụng. Hãy tải lại trang để kiểm tra." : "Chưa xác minh được kết quả. Hãy tải lại trang để kiểm tra trước khi thử lại."); }
    finally { setBusy(false); }
  }
  async function confirmReturn() {
    if (!booking || busy) return;
    setBusy(true);
    try {
      if (!await NotificationService.confirm(returnConfirmation(booking.returnUtc, money(booking.dueAtPickup)))) return;
      await apiRequest(`/api/admin/bookings/${encodeURIComponent(id)}/return`, { method: "POST" });
      window.dispatchEvent(new Event("sangrental:fleet-status-changed"));
      setBooking(await apiRequest<Booking>(`/api/admin/bookings/${encodeURIComponent(id)}`));
      await NotificationService.success("Đã ghi nhận thu hồi xe. Xe cần được kiểm tra trước khi cho thuê lại.");
    } catch (failure) { await NotificationService.error(failure instanceof ApiError && failure.status === 409 ? "Không thể ghi nhận trả xe: đơn chưa đủ điều kiện hoặc xe chưa được bàn giao. Vui lòng kiểm tra lại." : "Chưa xác minh được kết quả. Vui lòng tải lại trang để kiểm tra trước khi thử lại."); }
    finally { setBusy(false); }
  }
  const paid = booking?.balancePaid ? booking.totalAmount : booking?.manuallyPaid ? booking.manualDueNowRecorded ? booking.dueNow : undefined : booking?.verifiedOnlineAmount;
  const printableDocuments = documents?.filter(document => document.kind === "IdentityDocument" || document.kind === "DrivingLicense");
  const printImagesLoading = documentsEnabled && ((!documents && !documentError) || !!printableDocuments?.some(document => !printImageStates[document.id]));
  const printImagesFailed = documentsEnabled && (!!documentError && !documents || !!printableDocuments?.some(document => printImageStates[document.id] === "error"));
  const printLogoFailed = !!printSettings?.logoUrl && printLogoStates[printSettings.logoUrl] === "error";
  const printLogoUrl = printSettings?.logoUrl && !printLogoFailed ? printSettings.logoUrl : "/sangrental-icon.svg";
  const printLogoLoading = !printLogoStates[printLogoUrl];
  const signingKinds = signingAsset ? signingAsset.combined ? ["signature"] : ["signature", "seal"] : [];
  const signingImagesLoading = signingKinds.some(kind => !signingImageStates[kind]);
  const signingImagesFailed = signingError || signingKinds.some(kind => signingImageStates[kind] === "error");
  return <div className="booking-detail-page"><header className="detail-top"><div><Link href="/orders" className="detail-back booking-detail-actions"><FontAwesomeIcon icon={faArrowLeft} aria-hidden="true" /> Danh sách đơn đặt xe</Link>{booking && <div className="detail-heading"><h1>Đơn #{booking.paymentReference}</h1><span className={`profile-status ${booking.status === "Confirmed" ? "is-confirmed" : ""}`}>{booking.returned ? "Đã trả xe" : labels[booking.status] ?? "Cần kiểm tra"}</span><span className="detail-choice">{booking.paymentChoice === "Full" ? "Thanh toán toàn bộ" : booking.paymentChoice === "Advance" ? "Trả trước" : booking.paymentChoice}</span><span className="detail-created">• Tạo lúc {date(booking.createdAtUtc)}</span></div>}</div><div className="detail-top-actions booking-detail-actions"><button type="button" disabled={!booking || booking.handedOver === undefined || printSettingsLoading || printLogoLoading || printImagesLoading || signingLoading || signingImagesLoading || (!!booking?.handedOver && (!isAdmin || signatureBookingId !== id || customerSignatureState !== "loaded")) || uploading} onClick={() => window.print()} className="detail-button"><FontAwesomeIcon icon={faPrint} aria-hidden="true" /> In đơn</button>{isAdmin && booking && process.env.NEXT_PUBLIC_MANUAL_PAYMENTS_ENABLED === "true" && booking.status === "Held" && <button type="button" disabled={busy} onClick={() => void confirmPayment()} className="detail-button detail-button-primary">Xác nhận đã thanh toán</button>}{booking && (process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_BOOKING_RETURNS_ENABLED === "true") && !booking.returned && booking.status === "Confirmed" && <button type="button" disabled={busy} onClick={() => void confirmReturn()} className="detail-button detail-button-primary">Xác nhận thu hồi xe</button>}</div></header>{booking && booking.handedOver === undefined && <p role="alert" className="mb-4 text-sm text-destructive">Không xác định được trạng thái bàn giao. Vui lòng cập nhật API và tải lại trang.</p>}{booking?.handedOver && !isAdmin && <p role="alert" className="mb-4 text-sm text-destructive">Chỉ Admin được phép in chữ ký bàn giao của khách hàng.</p>}{booking?.handedOver && customerSignatureState === "error" && <p role="alert" className="mb-4 text-sm text-destructive">Không tải được chữ ký khách hàng để in. Vui lòng tải lại trang và thử lại.</p>}{signingImagesFailed && <p role="alert" className="mb-4 text-sm text-destructive">Không tải được ảnh chữ ký và dấu mộc công ty để in.</p>}{printImagesFailed && <p role="alert" className="mb-4 text-sm text-destructive">Không tải được ảnh giấy tờ để in. Vui lòng tải lại trang và thử lại.</p>}{error && <p role="alert" className="text-destructive">{error}</p>}{!booking && !error && <p>Đang tải đơn đặt xe...</p>}{booking && <article className="booking-print booking-profile">
      <PrintReceipt customerSignature={customerSignature && signatureBookingId === id && booking.handedOver ? <Image src={customerSignature} alt="Chữ ký khách hàng" width={300} height={140} unoptimized loading="eager" onLoad={() => setCustomerSignatureState("loaded")} onError={() => setCustomerSignatureState("error")} /> : undefined} booking={booking} settings={printSettings} paid={paid} documents={documentsEnabled ? documents : null} imageStates={printImageStates} onImageState={(documentId, state) => setPrintImageStates(current => current[documentId] === state ? current : { ...current, [documentId]: state })} documentLoadFailed={!!documentError && !documents} logoFailed={printLogoFailed} signingAsset={signingAsset} onSigningImageState={(kind, state) => setSigningImageStates(current => current[kind] === state ? current : { ...current, [kind]: state })} onLogoState={(url, state) => setPrintLogoStates(current => current[url] === state ? current : { ...current, [url]: state })} />
      <h1 className="mock-print-title">Đơn #{booking.paymentReference}</h1>
      <section className={`mock-progress profile-card ${booking.status === "Cancelled" || booking.status === "Expired" ? "is-cancelled" : ""}`} aria-label="Tiến trình đơn hàng">
        <div className="mock-step is-done"><span><FontAwesomeIcon icon={faCheck} /></span><div><strong>Đã đặt xe</strong><small>{date(booking.createdAtUtc)}</small></div></div>
        <div className={`mock-step ${booking.status === "Confirmed" || booking.returned ? "is-done" : ""}`}><span><FontAwesomeIcon icon={faCheck} /></span><div><strong>Đã thanh toán</strong><small>{booking.status === "Confirmed" || booking.returned ? booking.paidAtUtc ? date(booking.paidAtUtc) : "Chưa có thời gian xác nhận" : booking.status === "Cancelled" || booking.status === "Expired" ? "Đơn đã hủy" : "Chưa hoàn thành"}</small></div></div>
        <div className={`mock-step ${booking.handedOver ? "is-done" : ""}`}><span><FontAwesomeIcon icon={faClock} /></span><div><strong>Đã giao xe</strong><small>{booking.handedOver === undefined ? "Chưa xác định" : booking.handedOver ? booking.handedOverAtUtc ? date(booking.handedOverAtUtc) : "Chưa có thời gian xác nhận" : booking.status === "Cancelled" || booking.status === "Expired" ? "Đơn đã hủy" : <>Dự kiến {routeDate(booking.pickupUtc)}</>}</small></div></div>
        <div className={`mock-step ${booking.returned ? "is-done" : ""}`}><span><FontAwesomeIcon icon={faHouse} /></span><div><strong>Đã trả xe</strong><small>{booking.returned ? booking.returnedAtUtc ? date(booking.returnedAtUtc) : "Chưa có thời gian xác nhận" : booking.status === "Cancelled" || booking.status === "Expired" ? "Đơn đã hủy" : <>Dự kiến {routeDate(booking.returnUtc)}</>}</small></div></div>
      </section>
      <section className="mock-customer profile-card"><div className="profile-contact"><span className="profile-avatar">{booking.customerName.trim().slice(0, 1).toUpperCase()}</span><div><strong>{booking.customerName}</strong><p><FontAwesomeIcon icon={faPhone} /> {booking.phone}</p><p><FontAwesomeIcon icon={faEnvelope} /> {booking.email || "Chưa cập nhật email"}</p></div></div><div className="mock-contact-actions booking-detail-actions"><a href={`tel:${booking.phone}`}><FontAwesomeIcon icon={faPhone} /> Gọi khách hàng</a>{booking.email && <a href={`mailto:${booking.email}`}><FontAwesomeIcon icon={faEnvelope} /> Gửi email</a>}</div></section>
      <div className="mock-columns">
        <section className="profile-card mock-trip"><h2><FontAwesomeIcon icon={faMotorcycle} /> Xe & lịch trình thuê</h2><div className="mock-vehicle"><div className="mock-vehicle-image">{booking.modelId && booking.modelImageId ? <Image unoptimized width={240} height={150} src={`/api/admin/catalog/models/${encodeURIComponent(booking.modelId)}/images/${encodeURIComponent(booking.modelImageId)}/content`} alt={booking.modelName} /> : <FontAwesomeIcon icon={faMotorcycle} />}</div><div><strong>{booking.modelName}</strong><p>Biển số: <span className="mock-plate">{booking.licensePlate === undefined ? "Chưa tải được" : booking.licensePlate || "Chưa có biển số"}</span></p><small>Màu xe: {booking.colorName || "Chưa cập nhật"}</small></div></div><div className="mock-route"><div><strong><FontAwesomeIcon icon={faLocationDot} /> Nhận xe</strong><p>{routeDate(booking.pickupUtc)}</p><small>{booking.pickupLocation}</small></div><div><strong><FontAwesomeIcon icon={faFlag} /> Trả xe</strong><p>{routeDate(booking.returnUtc)}</p><small>{booking.returnLocation}</small></div></div></section>
        <section className="profile-card mock-payment">
          <div className="payment-card-heading"><h2><FontAwesomeIcon icon={faCreditCard} aria-hidden="true" /> Chi phí & thanh toán</h2>{paid !== undefined && booking.totalAmount > 0 && paid >= booking.totalAmount && <span className="payment-paid-badge">Đã thanh toán đủ</span>}</div>
          <dl className="payment-costs">
            <div className="booking-detail-row"><dt>Tiền thuê xe <span className="payment-rate">(<span className="payment-daily-rate">{money(booking.dailyRate)}</span> × <span className="payment-days">{booking.chargeableDays}</span> ngày)</span></dt><dd>{money(booking.rentalAmount)}</dd></div>
            <div className="booking-detail-row payment-discount"><dt>Giảm giá ưu đãi</dt><dd>{booking.discountAmount > 0 ? "−" : ""}{money(booking.discountAmount)}</dd></div>
            <div className="booking-detail-row"><dt>Phí giao xe</dt><dd>{money(booking.deliveryFee)}</dd></div>
            <div className="booking-detail-row payment-grand-total"><dt>Tổng cộng</dt><dd>{money(booking.totalAmount)}</dd></div>
          </dl>
          <dl className="payment-summary"><div><dt>Phương án</dt><dd>{booking.paymentChoice === "Full" ? "Thanh toán toàn bộ" : booking.paymentChoice === "Advance" ? "Trả trước" : booking.paymentChoice}</dd></div><div><dt>Đã nhận</dt><dd>{paid === undefined ? booking.manuallyPaid ? "Cần đối soát" : "Chưa tải được" : money(paid)}</dd></div><div><dt>Thanh toán ngay theo đơn</dt><dd>{money(booking.dueNow)}</dd></div><div><dt>Còn lại theo đơn</dt><dd>{money(booking.dueAtPickup)}</dd></div></dl>
          {isAdmin && booking.manuallyPaid && !booking.manualDueNowRecorded && <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"><p>Khoản duyệt tay cũ cần đối chiếu chứng từ để xác nhận số tiền thực nhận.</p><div className="mt-2 flex flex-wrap gap-2"><button type="button" disabled={busy} onClick={() => void reconcileManualPayment(booking.dueNow)} className="rounded-lg border border-amber-400 bg-white px-3 py-2 font-semibold disabled:opacity-50">Đã nhận {money(booking.dueNow)}</button>{booking.totalAmount !== booking.dueNow && <button type="button" disabled={busy} onClick={() => void reconcileManualPayment(booking.totalAmount)} className="rounded-lg border border-amber-400 bg-white px-3 py-2 font-semibold disabled:opacity-50">Đã nhận đủ {money(booking.totalAmount)}</button>}</div></div>}
        </section>
      </div>
      {isAdmin && <section className="booking-detail-section booking-documents">
        <h2><FontAwesomeIcon icon={faIdCard} aria-hidden="true" /> Giấy tờ tùy thân (CCCD & GPLX)</h2>
        <p className="booking-documents-description">Kiểm tra hoặc tải lên ảnh giấy tờ để lưu hồ sơ bàn giao xe</p>
        {documentError && <p role="alert" className="mb-3 text-sm text-destructive">{documentError}</p>}
        {documentsEnabled && !documents ? <p className="text-sm text-muted-foreground">{documentError ? "Chưa tải được giấy tờ." : "Đang tải giấy tờ..."}</p> : <div className="booking-document-grid">
          {([ ["IdentityDocument", "Ảnh CCCD / CMND", "CCCD"], ["DrivingLicense", "Ảnh Giấy phép lái xe (GPLX)", "GPLX"] ] as const).map(([kind, label, shortLabel]) => {
            const document = documents?.find(item => item.kind === kind);
            const inputId = `booking-document-${kind}`;
            const uploadAvailable = documentsEnabled && uploadEnabled && !document;
            return <div className="booking-document" key={kind}>
              <div className="booking-document-header"><div><h3>{label}</h3><span className={`booking-document-status ${document ? "is-uploaded" : ""}`}>{!documentsEnabled ? "Chưa bật" : document ? "Đã tải lên" : "Chưa có ảnh"}</span></div>
                {uploadAvailable && <label htmlFor={inputId} className="booking-document-upload-link booking-detail-actions">+ Tải ảnh lên</label>}
              </div>
              {uploadAvailable && <input id={inputId} type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading} className="sr-only" onChange={event => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ""; if (file) void uploadDocument(kind === "IdentityDocument" ? "identity" : "license", file); }} />}
              {document ? <a className="booking-document-preview" href={`/api/admin/bookings/${encodeURIComponent(id)}/documents/${encodeURIComponent(document.id)}`} target="_blank" rel="noopener noreferrer" aria-label={`Mở ảnh ${shortLabel} kích thước lớn`}><Image unoptimized width={800} height={500} src={`/api/admin/bookings/${encodeURIComponent(id)}/documents/${encodeURIComponent(document.id)}`} alt={label} className="booking-document-image" onError={() => setPrintImageStates(current => ({ ...current, [document.id]: "error" }))} /><span className="booking-document-zoom">{printImageStates[document.id] === "error" ? "Không tải được ảnh" : "Phóng to"}</span></a> : <div className="booking-document-empty"><span className="booking-document-icon"><FontAwesomeIcon icon={faImage} aria-hidden="true" /></span><p>{documentsEnabled ? `Chưa có ảnh ${shortLabel}` : "Chức năng giấy tờ chưa được bật."}</p>{uploadAvailable && <label htmlFor={inputId} className="booking-document-choose booking-detail-actions">{uploading ? "Đang tải ảnh…" : "Chọn ảnh tải lên"}</label>}</div>}
            </div>;
          })}
        </div>}
      </section>}
      {isAdmin && booking.handedOver && <section className="booking-detail-section booking-documents">
        <h2>Chữ ký khách hàng khi bàn giao</h2>
        {customerSignature && signatureBookingId === id ? <Image src={customerSignature} alt="Chữ ký khách hàng khi bàn giao" width={300} height={140} unoptimized onLoad={() => setCustomerSignatureState("loaded")} onError={() => setCustomerSignatureState("error")} /> : <p role={customerSignatureState === "error" ? "alert" : "status"}>{customerSignatureState === "error" ? "Không tải được chữ ký khách hàng. Vui lòng tải lại trang và thử lại." : "Đang tải chữ ký khách hàng..."}</p>}
      </section>}
      {isAdmin && booking.handedOver && <section className="booking-detail-section booking-documents">
        <h2>Ảnh và video tình trạng xe khi bàn giao</h2>
        {handoverEvidenceError ? <p role="alert">Không tải được ảnh và video bàn giao. Vui lòng tải lại trang và thử lại.</p> : handoverEvidence?.bookingId !== id ? <p role="status">Đang tải ảnh và video bàn giao...</p> : handoverEvidence.items.length === 0 ? <p>Biên bản này không có ảnh hoặc video bàn giao để hiển thị.</p> : <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {handoverEvidence.items.map((item, index) => {
            const src = `data:${item.mediaType};base64,${item.data}`;
            return <div key={index} className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50 p-2">{item.mediaType.startsWith("video/") ? <video src={src} controls preload="metadata" aria-label={`Video bàn giao ${index + 1}`} className="max-h-64 w-full" /> : <Image src={src} alt={`Ảnh tình trạng xe khi bàn giao ${index + 1}`} width={800} height={500} unoptimized className="max-h-64 w-full object-contain" />}</div>;
          })}
        </div>}
      </section>}
      {booking.vatCompanyName && <section className="profile-card p-5"><h2 className="mb-3 text-lg font-bold">Thông tin xuất hóa đơn VAT</h2><dl className="grid gap-3 break-words sm:grid-cols-2">{[["Tên công ty", booking.vatCompanyName], ["Mã số thuế", booking.vatTaxCode], ["Email nhận hóa đơn", booking.vatEmail], ["Địa chỉ công ty", booking.vatAddress]].map(([label, value]) => <div key={label}><dt className="font-semibold">{label}</dt><dd>{value || "—"}</dd></div>)}</dl></section>}
      <section className="profile-card mock-extra"><div className="mock-tabs" role="tablist" aria-label="Thông tin bổ sung"><button type="button" role="tab" aria-selected={detailTab === "note"} onClick={() => setDetailTab("note")}><FontAwesomeIcon icon={faCommentDots} /> Ghi chú khách hàng</button><button type="button" role="tab" aria-selected={detailTab === "history"} onClick={() => setDetailTab("history")}><FontAwesomeIcon icon={faClockRotateLeft} /> Lịch sử cập nhật</button></div><div role="tabpanel">{detailTab === "note" ? <p className="mock-note whitespace-pre-wrap break-words">{booking.customerNote === undefined ? "Chưa tải được ghi chú" : booking.customerNote || "Không có ghi chú"}</p> : <div className="profile-history"><strong>Đơn hàng được tạo</strong><span>{date(booking.createdAtUtc)}</span></div>}</div></section>

</article>}</div>;
}
