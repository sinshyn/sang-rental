"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faMagnifyingGlass, faFilter, faChevronDown, faChevronRight } from "@fortawesome/free-solid-svg-icons";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Pagination } from "@/components/ui/pagination";
import { apiRequest, ApiError } from "@/services/api-client";
import { BookingDocuments } from "@/components/booking-documents";
import { HandoverDialog } from "@/components/handover-dialog";
import { NotificationService } from "@/services/notification-service";
import { VehicleThumbnail } from "@/components/vehicle-thumbnail";
import { BookingColumnFilter } from "@/components/ui/booking-column-filter";
import { isBookingOverdue } from "@/lib/booking-overdue";
import { returnConfirmation } from "@/lib/booking-return";

type Item = { id: string; customerName: string; phone: string; email: string | null; modelName: string; modelId?: string; modelImageId?: string | null; licensePlate?: string | null; pickupLocation: string;
  returnLocation: string; pickupUtc: string; returnUtc: string; status: string; returned: boolean; handedOver?: boolean; totalAmount: number; dueNow: number; dueAtPickup: number; paymentReference: string; verifiedOnlineAmount?: number; manuallyPaid?: boolean; manualDueNowRecorded?: boolean; balancePaid?: boolean };
type Result = { items: Item[]; hasNext: boolean; viewCutoffUtc?: string; total?: number; paymentFilterSupported?: boolean; columnFiltersSupported?: boolean; categories?: { id: string; name: string }[]; counts?: { status: string; returned: boolean; count: number }[] };
const date = (value: string) => new Date(value.endsWith("Z") ? value : `${value}Z`).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
const money = (value: number) => new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(value);

function PaymentTypeBadge({ item }: { item: Item }) {
  const qr = (item.verifiedOnlineAmount ?? 0) > 0;
  return <div className="flex flex-col items-start gap-1">{item.manuallyPaid && <span className="rounded-full border border-[#c8aaa0] bg-[#faf6f4] px-2 py-1 text-xs font-semibold text-[#85584a]">Admin duyệt tay</span>}{qr && <span className="rounded-full border border-[#9bbfd6] bg-[#f2f8fc] px-2 py-1 text-xs font-semibold text-[#17527a]">Chuyển khoản QR code</span>}{!item.manuallyPaid && !qr && <span className="text-xs text-slate-500">{item.verifiedOnlineAmount === undefined ? "Chưa tải được" : "Chưa thanh toán"}</span>}</div>;
}

export function BookingList({ isAdmin }: { isAdmin: boolean }) {
  const router = useRouter();
  const [page, setPage] = useState(1); const [pageSize, setPageSize] = useState(15);
  const [result, setResult] = useState<Result | null>(null); const [error, setError] = useState("");
  const [now, setNow] = useState(0);
  useEffect(() => { const update = () => setNow(Date.now()); update(); const timer = window.setInterval(update, 30000); return () => window.clearInterval(timer); }, []);
  const listViewed = useRef(false);
  const [returnsDue, setReturnsDue] = useState<number | null>(null);
  const [returnBusy, setReturnBusy] = useState(false);
  const [paymentBusy, setPaymentBusy] = useState(false);
  const [cancelBusy, setCancelBusy] = useState(false);
  const [handoverBooking, setHandoverBooking] = useState<Item | null>(null);
  const [refreshVersion, setRefreshVersion] = useState(0);
  useEffect(() => { const timer = window.setInterval(() => { if (document.visibilityState === "visible") setRefreshVersion(value => value + 1); }, 30000); return () => window.clearInterval(timer); }, []);
  const [search, setSearch] = useState(""); const [query, setQuery] = useState("");
  const [status, setStatus] = useState(""); const [sort, setSort] = useState("newest");
  const [paymentType, setPaymentType] = useState("");
  const [orderCode, setOrderCode] = useState(""); const [plate, setPlate] = useState(""); const [categoryId, setCategoryId] = useState("");
  const [columnQuery, setColumnQuery] = useState({ orderCode: "", plate: "" });
  useEffect(() => {
    const onOrdersOpened = () => { listViewed.current = false; setRefreshVersion(value => value + 1); };
    window.addEventListener("sangrental:orders-opened", onOrdersOpened);
    return () => window.removeEventListener("sangrental:orders-opened", onOrdersOpened);
  }, []);
  useEffect(() => { const timer = window.setTimeout(() => { setPage(1); setColumnQuery({ orderCode: orderCode.trim(), plate: plate.trim() }); }, 300); return () => window.clearTimeout(timer); }, [orderCode, plate]);
  const [expanded, setExpanded] = useState<string | null>(null);
  useEffect(() => { const timer = window.setTimeout(() => { setPage(1); setQuery(search.trim()); }, 300); return () => window.clearTimeout(timer); }, [search]);
  async function confirmReturn(item: Item) {
    if (returnBusy || paymentBusy || cancelBusy) return;
    setReturnBusy(true);
    try {
      const confirmed = await NotificationService.confirm(returnConfirmation(item.returnUtc, money(item.dueAtPickup)));
      if (!confirmed) return;
      await apiRequest(`/api/admin/bookings/${encodeURIComponent(item.id)}/return`, { method: "POST" });
      window.dispatchEvent(new Event("sangrental:fleet-status-changed"));
      setRefreshVersion(current => current + 1);
      const due = await apiRequest<{ count: number }>("/api/admin/bookings/returns-due").catch(() => null);
      setReturnsDue(due?.count ?? null);
      await NotificationService.success("Đã ghi nhận thu hồi xe. Xe cần được kiểm tra trước khi cho thuê lại.");
    } catch (failure) { setRefreshVersion(current => current + 1); await NotificationService.error(failure instanceof ApiError && failure.status === 409 ? "Không thể ghi nhận trả xe: đơn chưa đủ điều kiện hoặc xe chưa được bàn giao. Vui lòng kiểm tra lại." : "Chưa xác minh được kết quả. Vui lòng kiểm tra lại danh sách trước khi thử lại."); }
    finally { setReturnBusy(false); }
  }
  async function confirmPayment(item: Item) {
    if (paymentBusy || returnBusy || cancelBusy) return;
    setPaymentBusy(true);
    try {
      if (!await NotificationService.confirm(`Xác nhận đã nhận đủ ${money(item.dueNow)} cho đơn ${item.paymentReference}?`)) return;
      await apiRequest(`/api/admin/bookings/${encodeURIComponent(item.id)}/confirm-payment`, { method: "POST" });
      setRefreshVersion(current => current + 1);
      await NotificationService.success("Đã ghi nhận thanh toán.");
    } catch (failure) {
      setRefreshVersion(current => current + 1);
      await NotificationService.error(failure instanceof ApiError && failure.status === 409 ? "Đơn đã hết hạn hoặc xe không còn khả dụng. Hãy kiểm tra lại danh sách." : "Chưa xác minh được kết quả. Hãy kiểm tra lại danh sách trước khi thử lại.");
    } finally { setPaymentBusy(false); }
  }
  async function cancelBooking(item: Item) {
    if (paymentBusy || returnBusy || cancelBusy) return;
    setCancelBusy(true);
    try {
      if (!await NotificationService.confirm(`Xác nhận xe của đơn ${item.paymentReference} chưa được giao cho khách? Đơn sẽ bị hủy và lịch xe được giải phóng ngay.`)) return;
      await apiRequest(`/api/admin/bookings/${encodeURIComponent(item.id)}/cancel`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ vehicleNotHandedOver: true }) });
      setRefreshVersion(current => current + 1);
      await NotificationService.success("Đã hủy đơn và giải phóng lịch xe.");
    } catch (failure) {
      setRefreshVersion(current => current + 1);
      await NotificationService.error(failure instanceof ApiError && failure.status === 409 ? "Không thể hủy đơn ở trạng thái hiện tại. Hãy kiểm tra lại danh sách." : "Chưa xác minh được kết quả hủy. Hãy kiểm tra lại danh sách trước khi thử lại.");
    } finally { setCancelBusy(false); }
  }
  useEffect(() => {
    let active = true;
    const refresh = () => { void apiRequest<{ count: number }>("/api/admin/bookings/returns-due")
      .then(data => { if (active) setReturnsDue(data.count); })
      .catch(() => { if (active) setReturnsDue(null); }); };
    refresh();
    const timer = window.setInterval(refresh, 60000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);
  useEffect(() => { let active = true; const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize), sort }); if (query) params.set("search", query); if (status) params.set("status", status); if (paymentType) params.set("paymentType", paymentType); if (columnQuery.orderCode) params.set("orderCode", columnQuery.orderCode); if (columnQuery.plate) params.set("plate", columnQuery.plate); if (categoryId) params.set("categoryId", categoryId); apiRequest<Result>(`/api/admin/bookings?${params}`)
    .then(data => { if (active) { setResult(data); setError(""); if (!listViewed.current && data.viewCutoffUtc) { listViewed.current = true; void apiRequest("/api/admin/bookings/list-viewed", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ asOfUtc: data.viewCutoffUtc }) }).then(() => window.dispatchEvent(new Event("sangrental:orders-viewed"))).catch(() => { listViewed.current = false; }); } } })
    .catch((cause: unknown) => { if (active) { setResult(null); setError(cause instanceof ApiError ? cause.status === 401 ? "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại." : cause.status === 403 ? "Tài khoản không có quyền xem đơn đặt xe." : `Không thể tải đơn đặt xe (lỗi máy chủ ${cause.status}). Vui lòng thử lại.` : "Không thể kết nối để tải đơn đặt xe. Vui lòng kiểm tra kết nối và thử lại."); } }); return () => { active = false; }; }, [page, pageSize, query, status, sort, paymentType, columnQuery, categoryId, refreshVersion]);
  const tabs = [{ value: "", label: "Tất cả" }, { value: "Held", label: "Chờ thanh toán" }, { value: "Confirmed", label: "Đã thanh toán" }, { value: "Handover", label: "Đã giao xe" }, { value: "Overdue", label: "Đã quá hạn" }, { value: "Returned", label: "Đã trả xe" }, { value: "Cancelled", label: "Đã hủy" }];
  const tabColors: Record<string, { selected: string; idle: string }> = {
    "": { selected: "bg-slate-900 text-white", idle: "text-slate-600 hover:bg-slate-100" },
    Held: { selected: "bg-amber-100 text-amber-800", idle: "text-amber-800 hover:bg-amber-50" },
    Confirmed: { selected: "bg-emerald-100 text-emerald-800", idle: "text-emerald-800 hover:bg-emerald-50" },
    Handover: { selected: "bg-sky-100 text-sky-800", idle: "text-sky-800 hover:bg-sky-50" },
    Overdue: { selected: "bg-orange-100 text-[#dc3f0a]", idle: "text-[#dc3f0a] hover:bg-orange-50" },
    Returned: { selected: "bg-violet-100 text-violet-800", idle: "text-violet-800 hover:bg-violet-50" },
    Cancelled: { selected: "bg-rose-100 text-rose-800", idle: "text-rose-800 hover:bg-rose-50" },
  };
  const count = (value: string) => value === "" ? result?.total : result?.counts?.filter(x => value === "Returned" ? x.returned : !x.returned && (x.status === value || value === "Cancelled" && x.status === "Expired")).reduce((sum, x) => sum + x.count, 0);
  return <div className="space-y-5">{handoverBooking && <HandoverDialog booking={handoverBooking} onClose={() => setHandoverBooking(null)} onCompleted={() => { setHandoverBooking(null); setRefreshVersion(value => value + 1); }} />}<PageHeader title="Đơn đặt xe" />
    {returnsDue !== null && returnsDue > 0 && <p role="status" className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">Có {returnsDue} đơn đã xác nhận đến giờ trả xe. Vui lòng kiểm tra việc thu hồi xe.</p>}
    <Card><CardContent className="px-0 pt-0">
    {result && !result.counts && <p role="alert" className="mx-5 mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">API đang dùng phiên bản cũ. Hãy khởi động lại backend để sử dụng bộ lọc và tìm kiếm.</p>}
    {result && !result.paymentFilterSupported && <p role="alert" className="mx-5 mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">API chưa hỗ trợ lọc loại thanh toán. Hãy khởi động lại backend để sử dụng bộ lọc.</p>}
    {result && !result.columnFiltersSupported && <p role="alert" className="mx-5 mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">API chưa hỗ trợ bộ lọc theo cột. Hãy khởi động lại backend để sử dụng.</p>}
    <fieldset disabled={!!result && !result.counts}>
    <div className="border-b border-border px-5 pt-4"><div className="flex flex-wrap gap-1" role="group" aria-label="Lọc trạng thái đơn">{tabs.map(tab => <button key={tab.value} type="button" aria-pressed={status === tab.value} onClick={() => { setStatus(tab.value); setPage(1); setExpanded(null); }} className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${status === tab.value ? tabColors[tab.value].selected : tabColors[tab.value].idle}`}>{tab.label}{count(tab.value) !== undefined && <span className="ml-1.5 text-xs opacity-70">{count(tab.value)}</span>}</button>)}</div><div className="flex flex-wrap items-center justify-between gap-3 py-3"><label className="relative w-full max-w-md"><span className="sr-only">Tìm đơn đặt xe</span><FontAwesomeIcon icon={faMagnifyingGlass} aria-hidden="true" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={search} onChange={event => setSearch(event.target.value)} maxLength={150} placeholder="Tìm mã đơn, tên khách, SĐT, tên xe..." className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm outline-none focus:border-primary" /></label><label><span className="sr-only">Sắp xếp đơn</span><select value={sort} onChange={event => { setSort(event.target.value); setPage(1); }} className="h-10 min-w-36 rounded-lg border border-slate-200 bg-white px-3 text-sm"><option value="newest">Mới nhất</option><option value="oldest">Cũ nhất</option></select></label></div></div>
    </fieldset>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {result && <><div className="overflow-x-auto rounded-xl border border-border"><table className="admin-data-table data-table w-full min-w-[1050px] text-left text-sm"><thead className="border-b border-border"><tr><th className="px-5 py-3"><div className="flex items-center gap-2">Mã đơn <BookingColumnFilter label="mã đơn" active={!!orderCode}><label className="block">Tìm mã đơn<input autoFocus disabled={!result.columnFiltersSupported} value={orderCode} onChange={event => { setOrderCode(event.target.value); setExpanded(null); }} maxLength={150} placeholder="Nhập mã đơn" className="mt-1 h-9 w-full rounded border border-border bg-background px-2" /></label><button type="button" onClick={() => setOrderCode("")} className="text-primary">Bỏ lọc</button></BookingColumnFilter></div></th><th className="px-3 py-3">Khách hàng</th><th className="px-3 py-3"><div className="flex items-center gap-2">Xe thuê <BookingColumnFilter label="xe thuê" active={!!categoryId || !!plate}><label className="block">Phân loại xe<select disabled={!result.columnFiltersSupported} value={categoryId} onChange={event => { setCategoryId(event.target.value); setPage(1); setExpanded(null); }} className="mt-1 h-9 w-full rounded border border-border bg-background px-2"><option value="">Tất cả loại xe</option>{result.categories?.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label><label className="block">Biển số<input disabled={!result.columnFiltersSupported} value={plate} onChange={event => { setPlate(event.target.value); setExpanded(null); }} maxLength={32} placeholder="Nhập biển số" className="mt-1 h-9 w-full rounded border border-border bg-background px-2" /></label><button type="button" onClick={() => { setPlate(""); setCategoryId(""); setPage(1); }} className="text-primary">Bỏ lọc</button></BookingColumnFilter></div></th><th className="px-3 py-3">Thời gian nhận → trả</th><th className="px-3 py-3 text-right">Tổng tiền</th><th className="px-3 py-3"><div className="flex items-center gap-2"><span>Loại thanh toán</span><label className={`relative inline-flex items-center ${paymentType ? "text-primary" : "text-slate-500"}`}><span className="sr-only">Lọc loại thanh toán</span><FontAwesomeIcon icon={faFilter} aria-hidden="true" className="h-3 w-3" /><select aria-label="Lọc loại thanh toán" value={paymentType} disabled={!result.paymentFilterSupported} onChange={event => { setPaymentType(event.target.value); setPage(1); setExpanded(null); }} className="absolute inset-0 h-full w-full cursor-pointer opacity-0 focus-visible:outline focus-visible:outline-2 disabled:cursor-not-allowed"><option value="">Tất cả thanh toán</option><option value="Qr">Chuyển khoản QR code</option><option value="Admin">Admin duyệt tay</option></select></label></div></th><th className="px-3 py-3"><div className="flex items-center gap-2">Trạng thái <BookingColumnFilter label="trạng thái" active={!!status}><label className="block">Trạng thái đơn<select value={status} onChange={event => { setStatus(event.target.value); setPage(1); setExpanded(null); }} className="mt-1 h-9 w-full rounded border border-border bg-background px-2">{tabs.map(tab => <option key={tab.value} value={tab.value}>{tab.label}</option>)}</select></label></BookingColumnFilter></div></th><th className="px-3 py-3"><span className="sr-only">Chi tiết</span></th></tr></thead><tbody>{result.items.map(item => { const paid = item.balancePaid ? item.totalAmount : item.manuallyPaid ? item.manualDueNowRecorded ? item.dueNow : undefined : item.verifiedOnlineAmount; const open = expanded === item.id; const state = item.returned ? "Returned" : item.handedOver && item.status === "Confirmed" ? "Handover" : item.status; const overdue = isBookingOverdue(item, now); return <Fragment key={item.id}><tr className="border-b border-slate-100 hover:bg-slate-50/70"><td className="px-5 py-4 font-semibold text-slate-900">{item.paymentReference}</td><td className="px-3 py-4 font-medium text-slate-900">{item.customerName}<div className="mt-1 text-xs font-normal text-slate-500">{item.phone}</div></td><td className="px-3 py-4 text-slate-900"><div className="flex items-center gap-3"><VehicleThumbnail item={item} /><div className="min-w-0"><div className="font-medium">{item.modelName}</div><span className={`mt-1 inline-flex rounded-md border px-2 py-0.5 text-xs font-bold ${item.licensePlate ? "border-amber-300 bg-amber-50 text-amber-900" : "border-slate-200 bg-slate-50 text-slate-600"}`}>{item.licensePlate === undefined ? "Chưa tải được biển số" : item.licensePlate || "Chưa có biển số"}</span></div></div></td><td className="px-3 py-4 text-slate-700"><div className="whitespace-nowrap"><span className="font-medium text-blue-700">{date(item.pickupUtc)}</span> → <span className="font-medium text-pink-700">{date(item.returnUtc)}</span></div><div className="mt-1 max-w-72 text-xs text-slate-500">{item.pickupLocation} → {item.returnLocation}</div></td><td className="whitespace-nowrap px-3 py-4 text-right font-semibold text-slate-900">{money(item.totalAmount)}{item.status !== "Expired" && item.status !== "Cancelled" && <div className={`mt-1 text-xs font-semibold ${paid !== undefined && paid >= item.totalAmount ? "text-emerald-700 dark:text-emerald-400" : "text-amber-700 dark:text-amber-400"}`}>{paid === undefined ? item.manuallyPaid ? "Cần đối soát thanh toán" : "Chưa tải được thông tin thanh toán" : paid >= item.totalAmount ? "Đã thanh toán đủ" : `Cần thu thêm: ${money(Math.max(0, item.totalAmount - paid))}`}</div>}</td><td className="whitespace-nowrap px-3 py-4 text-slate-700"><PaymentTypeBadge item={item} /></td><td className="whitespace-nowrap px-3 py-4"><span className={`relative inline-flex items-center rounded-full px-3 py-2 text-xs font-semibold ${overdue ? "bg-orange-100 text-[#dc3f0a]" : state === "Held" ? "bg-amber-100 text-amber-800" : state === "Confirmed" ? "bg-emerald-100 text-emerald-800" : state === "Handover" ? "bg-sky-100 text-sky-800" : state === "Returned" ? "bg-violet-100 text-violet-800" : "bg-rose-100 text-rose-800"}`}><select aria-label={`Trạng thái đơn ${item.paymentReference}`} value={overdue ? "Overdue" : state === "Expired" ? "Cancelled" : state} disabled={paymentBusy || returnBusy || cancelBusy || !(state === "Held" || state === "Confirmed" || state === "Handover")} onChange={event => { if (event.target.value === "Confirmed") void confirmPayment(item); else if (event.target.value === "Handover") setHandoverBooking(item); else if (event.target.value === "Returned") void confirmReturn(item); else if (event.target.value === "Cancelled") void cancelBooking(item); }} className="appearance-none bg-transparent pr-5 outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 disabled:cursor-default">{overdue && <option className="text-orange-800" value="Overdue" disabled>Đã quá hạn</option>}<option className="text-amber-800" value="Held" disabled={state !== "Held"}>Chờ thanh toán</option><option className="text-emerald-800" value="Confirmed" disabled={state !== "Confirmed" && !(state === "Held" && process.env.NEXT_PUBLIC_MANUAL_PAYMENTS_ENABLED === "true")} >Đã thanh toán</option>{(process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_HANDOVER_ENABLED === "true" || state === "Handover") && <option className="text-sky-800" value="Handover" disabled={state !== "Confirmed" && state !== "Handover"}>Đã giao xe</option>}<option className="text-violet-800" value="Returned" disabled={!isAdmin || (state !== "Returned" && !((state === "Confirmed" || state === "Handover") && (process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_BOOKING_RETURNS_ENABLED === "true")))}>Đã trả xe</option><option className="text-rose-800" value="Cancelled" disabled={!isAdmin || (state !== "Cancelled" && state !== "Expired" && state !== "Held" && state !== "Confirmed")}>Đã hủy</option>{!(state === "Held" || state === "Confirmed" || state === "Handover" || state === "Returned" || state === "Cancelled" || state === "Expired") && <option value={state}>Cần kiểm tra</option>}</select><FontAwesomeIcon icon={faChevronDown} aria-hidden="true" className="pointer-events-none absolute right-3 h-3 w-3" /></span></td><td className="px-3 py-4"><button type="button" onClick={() => router.push(`/orders/${encodeURIComponent(item.id)}`)} className="whitespace-nowrap text-xs font-medium text-primary hover:underline">Chi tiết <FontAwesomeIcon icon={open ? faChevronDown : faChevronRight} aria-hidden="true" className="ml-1" /></button></td></tr>{open && <tr className="border-b border-slate-100 bg-slate-50/60"><td colSpan={8} className="px-5 py-4"><div className="flex flex-wrap items-start gap-x-8 gap-y-3 text-sm text-slate-600"><div><span className="text-slate-500">Email: </span>{item.email || "—"}</div><div><span className="text-slate-500">Thanh toán ngay theo đơn: </span>{money(item.dueNow)}</div><div><span className="text-slate-500">Còn lại theo đơn: </span>{money(item.dueAtPickup)}</div><div><a href={`tel:${item.phone}`} className="text-primary hover:underline">{item.phone}</a></div></div>
        {(process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_BOOKING_RETURNS_ENABLED === "true") && !item.returned && item.status === "Confirmed" && <button type="button" disabled={returnBusy} onClick={() => void confirmReturn(item)} className="mt-3 rounded-lg bg-primary px-3 py-2 text-sm text-white disabled:opacity-50">Xác nhận thu hồi xe</button>}
        {isAdmin && process.env.NEXT_PUBLIC_BOOKING_DOCUMENTS_ENABLED === "true" && <BookingDocuments bookingId={item.id} />}</td></tr>}</Fragment>; })}</tbody></table></div>
      {result.items.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">Không tìm thấy đơn đặt xe.</p>}
      <div className="px-5 pt-4"><Pagination page={page} pageSize={pageSize} hasNext={result.hasNext} onPageChange={setPage} onPageSizeChange={size => { setPageSize(size); setPage(1); }} /></div></>}
  </CardContent></Card></div>;
}
