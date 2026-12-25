"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft, faPrint, faMotorcycle, faLocationDot, faFlag, faPhone, faEnvelope, faClock, faCheck, faHouse, faCreditCard, faCommentDots, faClockRotateLeft, faIdCard, faImage } from "@fortawesome/free-solid-svg-icons";
import { apiRequest, ApiError } from "@/services/api-client";
import { NotificationService } from "@/services/notification-service";
import "./booking-detail-print.css";

type Booking = { id: string; customerName: string; phone: string; email: string | null; customerNote?: string | null; dateOfBirth: string | null; modelName: string; modelId?: string; modelImageId?: string | null; colorName?: string | null; licensePlate?: string | null; pickupLocation: string; returnLocation: string; pickupUtc: string; returnUtc: string; createdAtUtc: string; expiresAtUtc: string; status: string; returned: boolean; dailyRate: number; chargeableDays: number; rentalAmount: number; discountAmount: number; deliveryFee: number; totalAmount: number; dueNow: number; dueAtPickup: number; paymentChoice: string; paymentReference: string; verifiedOnlineAmount?: number; manuallyPaid?: boolean };
type Document = { id: string; kind: "IdentityDocument" | "DrivingLicense" };
const labels: Record<string, string> = { Held: "Chờ thanh toán", Confirmed: "Đã xác nhận", Expired: "Đã hủy", Cancelled: "Đã hủy" };
const date = (value: string) => new Date(value.endsWith("Z") ? value : `${value}Z`).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
const routeDate = (value: string) => {
  const instant = new Date(value.endsWith("Z") ? value : `${value}Z`);
  return <>{instant.toLocaleTimeString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}<br />{instant.toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}</>;
};
const money = (value: number) => new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(value);


export function BookingDetail({ id }: { id: string }) {
  const [booking, setBooking] = useState<Booking | null>(null);
  const [documents, setDocuments] = useState<Document[] | null>(null);
  const [error, setError] = useState("");
  const [documentError, setDocumentError] = useState("");
  const [busy, setBusy] = useState(false);
  const [detailTab, setDetailTab] = useState<"note" | "history">("note");
  const [uploading, setUploading] = useState(false);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const initial = window.setTimeout(() => setNow(Date.now()), 0);
    const timer = window.setInterval(() => setNow(Date.now()), 60000);
    return () => { window.clearTimeout(initial); window.clearInterval(timer); };
  }, []);
  const documentsEnabled = process.env.NEXT_PUBLIC_BOOKING_DOCUMENTS_ENABLED === "true";
  const uploadEnabled = process.env.NEXT_PUBLIC_BOOKING_DOCUMENT_ADMIN_UPLOAD_ENABLED === "true";
  useEffect(() => { let active = true; apiRequest<Booking>(`/api/admin/bookings/${encodeURIComponent(id)}`).then(value => { if (active) setBooking(value); }).catch(failure => { if (active) setError(failure instanceof ApiError && failure.status === 404 ? "Không tìm thấy đơn hoặc API đang dùng phiên bản cũ. Hãy khởi động lại backend và thử lại." : failure instanceof ApiError && (failure.status === 401 || failure.status === 403) ? "Phiên đăng nhập đã hết hạn hoặc tài khoản không có quyền xem đơn." : "Không thể tải đơn đặt xe. Vui lòng thử lại hoặc kiểm tra kết nối backend."); }); return () => { active = false; }; }, [id]);
  useEffect(() => { if (!documentsEnabled) return; let active = true; apiRequest<Document[]>(`/api/admin/bookings/${encodeURIComponent(id)}/documents/`).then(value => { if (active) setDocuments(value); }).catch(() => { if (active) setDocumentError("Không thể tải giấy tờ."); }); return () => { active = false; }; }, [id, documentsEnabled]);
  async function uploadDocument(kind: "identity" | "license", file: File) {
    if (uploading || !uploadEnabled) return;
    if (file.size === 0 || file.size > 10 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) { setDocumentError("Chọn ảnh JPG, PNG hoặc WebP, tối đa 10 MB."); return; }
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
      if (!await NotificationService.confirm(`Xác nhận đã thu hồi xe? Số tiền còn lại theo đơn: ${money(booking.dueAtPickup)}. Vui lòng kiểm tra và thu nếu khách chưa thanh toán.`)) return;
      await apiRequest(`/api/admin/bookings/${encodeURIComponent(id)}/return`, { method: "POST" });
      setBooking({ ...booking, returned: true });
      await NotificationService.success("Đã ghi nhận thu hồi xe. Xe cần được kiểm tra trước khi cho thuê lại.");
    } catch { await NotificationService.error("Chưa xác minh được kết quả. Vui lòng tải lại trang để kiểm tra trước khi thử lại."); }
    finally { setBusy(false); }
  }
  const paid = booking?.manuallyPaid ? booking.totalAmount : booking?.verifiedOnlineAmount;
  return <div className="booking-detail-page"><header className="detail-top"><div><Link href="/orders" className="detail-back booking-detail-actions"><FontAwesomeIcon icon={faArrowLeft} aria-hidden="true" /> Danh sách đơn đặt xe</Link>{booking && <div className="detail-heading"><h1>Đơn #{booking.paymentReference}</h1><span className={`profile-status ${booking.status === "Confirmed" ? "is-confirmed" : ""}`}>{booking.returned ? "Đã thu hồi" : labels[booking.status] ?? "Cần kiểm tra"}</span><span className="detail-choice">{booking.paymentChoice === "Full" ? "Thanh toán toàn bộ" : booking.paymentChoice === "Advance" ? "Trả trước" : booking.paymentChoice}</span><span className="detail-created">• Tạo lúc {date(booking.createdAtUtc)}</span></div>}</div><div className="detail-top-actions booking-detail-actions"><button type="button" disabled={!booking} onClick={() => window.print()} className="detail-button"><FontAwesomeIcon icon={faPrint} aria-hidden="true" /> In đơn</button>{booking && process.env.NEXT_PUBLIC_MANUAL_PAYMENTS_ENABLED === "true" && booking.status === "Held" && <button type="button" disabled={busy} onClick={() => void confirmPayment()} className="detail-button detail-button-primary">Xác nhận đã thanh toán</button>}{booking && (process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_BOOKING_RETURNS_ENABLED === "true") && !booking.returned && booking.status === "Confirmed" && <button type="button" disabled={busy} onClick={() => void confirmReturn()} className="detail-button detail-button-primary">Xác nhận thu hồi xe</button>}</div></header>{error && <p role="alert" className="text-destructive">{error}</p>}{!booking && !error && <p>Đang tải đơn đặt xe...</p>}{booking && <article className="booking-print booking-profile">
      <h1 className="mock-print-title">Đơn #{booking.paymentReference}</h1>
      <section className="mock-progress profile-card" aria-label="Tiến trình đơn hàng">
        <div className="mock-step is-done"><span><FontAwesomeIcon icon={faCheck} /></span><div><strong>Đã đặt xe</strong><small>{date(booking.createdAtUtc)}</small></div></div>
        <div className={`mock-step ${booking.status === "Confirmed" ? "is-done" : ""}`}><span><FontAwesomeIcon icon={faCheck} /></span><div><strong>Đã xác nhận</strong><small>{booking.status === "Confirmed" ? "Đơn đã xác nhận" : "Chưa xác nhận"}</small></div></div>
        <div className={`mock-step ${booking.status === "Confirmed" && !booking.returned && now !== null && Date.parse(booking.pickupUtc.endsWith("Z") ? booking.pickupUtc : `${booking.pickupUtc}Z`) <= now ? "is-active" : ""}`}><span><FontAwesomeIcon icon={faClock} /></span><div><strong>Lịch nhận xe</strong><small>{routeDate(booking.pickupUtc)}</small></div></div>
        <div className={`mock-step ${booking.returned ? "is-done" : ""}`}><span><FontAwesomeIcon icon={faHouse} /></span><div><strong>Đã thu hồi</strong><small>{booking.returned ? "Đã thu hồi" : `Dự kiến ${routeDate(booking.returnUtc)}`}</small></div></div>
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
          <dl className="payment-summary"><div><dt>Phương án</dt><dd>{booking.paymentChoice === "Full" ? "Thanh toán toàn bộ" : booking.paymentChoice === "Advance" ? "Trả trước" : booking.paymentChoice}</dd></div><div><dt>Đã ghi nhận</dt><dd>{paid === undefined ? "Chưa tải được" : money(paid)}</dd></div><div><dt>Thanh toán ngay theo đơn</dt><dd>{money(booking.dueNow)}</dd></div><div><dt>Còn lại theo đơn</dt><dd>{money(booking.dueAtPickup)}</dd></div></dl>
        </section>
      </div>
      <section className="booking-detail-section booking-documents">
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
              {document ? <a className="booking-document-preview" href={`/api/admin/bookings/${encodeURIComponent(id)}/documents/${encodeURIComponent(document.id)}`} target="_blank" rel="noopener noreferrer" aria-label={`Mở ảnh ${shortLabel} kích thước lớn`}><Image unoptimized width={800} height={500} src={`/api/admin/bookings/${encodeURIComponent(id)}/documents/${encodeURIComponent(document.id)}`} alt={label} className="booking-document-image" /><span className="booking-document-zoom">Phóng to</span></a> : <div className="booking-document-empty"><span className="booking-document-icon"><FontAwesomeIcon icon={faImage} aria-hidden="true" /></span><p>{documentsEnabled ? `Chưa có ảnh ${shortLabel}` : "Chức năng giấy tờ chưa được bật."}</p>{uploadAvailable && <label htmlFor={inputId} className="booking-document-choose booking-detail-actions">{uploading ? "Đang tải ảnh…" : "Chọn ảnh tải lên"}</label>}</div>}
            </div>;
          })}
        </div>}
      </section>
      <section className="profile-card mock-extra"><div className="mock-tabs" role="tablist" aria-label="Thông tin bổ sung"><button type="button" role="tab" aria-selected={detailTab === "note"} onClick={() => setDetailTab("note")}><FontAwesomeIcon icon={faCommentDots} /> Ghi chú khách hàng</button><button type="button" role="tab" aria-selected={detailTab === "history"} onClick={() => setDetailTab("history")}><FontAwesomeIcon icon={faClockRotateLeft} /> Lịch sử cập nhật</button></div><div role="tabpanel">{detailTab === "note" ? <p className="mock-note whitespace-pre-wrap break-words">{booking.customerNote === undefined ? "Chưa tải được ghi chú" : booking.customerNote || "Không có ghi chú"}</p> : <div className="profile-history"><strong>Đơn hàng được tạo</strong><span>{date(booking.createdAtUtc)}</span></div>}</div></section>

</article>}</div>;
}
