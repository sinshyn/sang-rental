"use client";

import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowsRotate, faEnvelope, faEye, faIdCard, faPhone, faTrash, faUser } from "@fortawesome/free-solid-svg-icons";
import { CustomerDetailDialog } from "@/components/customer-detail-dialog";
import { PageHeader } from "@/components/layout/page-header";
import { ApiError, apiRequest } from "@/services/api-client";
import { NotificationService } from "@/services/notification-service";

type Customer = { id: string; userName: string | null; email: string | null; fullName?: string | null; identityNumber?: string | null; identityRestricted?: boolean; phone?: string | null; profileAvailable?: boolean; createdAtUtc: string | null; isActive: boolean; version: string | null };
type CustomerPage = { items: Customer[]; total: number; page: number; pageSize: number };

export function CustomerAccounts() {
  const [selectedCustomer, setSelectedCustomer] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<CustomerPage | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const [updating, setUpdating] = useState<string | null>(null);
  async function remove(customer: Customer) {
    if (updating || !customer.version) return;
    setUpdating(customer.id);
    try {
      if (!await NotificationService.confirm(`Xóa tài khoản ${customer.userName || "khách hàng"}? Các đơn liên quan sẽ trở thành đơn khách vãng lai.`)) return;
      await apiRequest(`/api/admin/customers/${customer.id}`, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ version: customer.version }) });
      if (data?.items.length === 1 && page > 1) changePage(page - 1); else refresh();
      await NotificationService.success("Đã xóa tài khoản khách hàng. Các đơn liên quan đã chuyển thành đơn khách vãng lai.");
    } catch (err) {
      await NotificationService.error(err instanceof ApiError && err.status === 409 ? "Dữ liệu đã thay đổi. Vui lòng tải lại danh sách." : "Không thể xóa tài khoản. Vui lòng thử lại.");
    } finally { setUpdating(null); }
  }
  async function changeActivity(customer: Customer) {
    if (updating || !customer.version) return;
    setUpdating(customer.id); setError("");
    try {
      await apiRequest(`/api/admin/customers/${customer.id}/activity`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isActive: !customer.isActive, version: customer.version }) });
      refresh();
    } catch {
      setError("Không thể cập nhật trạng thái. Hãy tải lại danh sách và thử lại.");
    } finally { setUpdating(null); }
  }
  function registrationDate(value: string | null) {
    if (!value) return "Chưa có dữ liệu";
    const date = new Date(value.endsWith("Z") ? value : `${value}Z`);
    return Number.isNaN(date.getTime()) ? "Chưa có dữ liệu" : new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" }).format(date);
  }
  function changePage(next: number) { setLoading(true); setError(""); setPage(next); }
  function refresh() { setLoading(true); setError(""); setReload(value => value + 1); }
  useEffect(() => {
    const controller = new AbortController();
    apiRequest<CustomerPage>(`/api/admin/customers?page=${page}`, { signal: controller.signal })
      .then(result => { if (!controller.signal.aborted) { setData(result); setError(""); } })
      .catch(err => { if (!controller.signal.aborted) { setData(null); setError(err instanceof ApiError && (err.status === 401 || err.status === 403) ? "Bạn không có quyền xem danh sách tài khoản." : "Không thể tải danh sách tài khoản. Vui lòng thử lại."); } })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [page, reload]);
  return <div className="space-y-6">
    {selectedCustomer && <CustomerDetailDialog key={selectedCustomer} id={selectedCustomer} onClose={() => setSelectedCustomer(null)} />}
    <PageHeader title="Khách hàng" description="Danh sách tài khoản khách hàng đã đăng ký." />
    <section className="space-y-4 rounded-xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-semibold">Tài khoản khách hàng{data ? ` (${data.total})` : ""}</h2><button type="button" onClick={refresh} disabled={loading} aria-label="Tải lại" title="Tải lại" className="rounded-lg border border-border px-3 py-2 text-sm font-semibold disabled:opacity-50"><FontAwesomeIcon icon={faArrowsRotate} aria-hidden="true" /></button></div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {loading ? <p role="status" className="text-sm text-muted-foreground">Đang tải...</p> : data?.items.length === 0 ? <p className="text-sm text-muted-foreground">Chưa có tài khoản ở trang này.</p> : <div className="overflow-x-auto rounded-xl border border-border"><table className="admin-data-table data-table w-full text-left text-sm"><thead><tr className="border-b border-border"><th scope="col" className="px-3 py-3">Tài khoản</th><th scope="col" className="px-3 py-3">Thông tin</th><th scope="col" className="px-3 py-3">Ngày đăng ký</th><th scope="col" className="px-3 py-3 text-center">Hoạt động</th><th scope="col" className="px-3 py-3 text-center">Thao tác</th></tr></thead><tbody>{data?.items.map(customer => <tr key={customer.id} className="border-b border-border last:border-0"><td className="break-all px-3 py-3"><span className="block font-medium">{customer.userName || "—"}</span></td><td className="px-3 py-3"><div className="space-y-1"><div className="flex items-center gap-2 font-medium"><FontAwesomeIcon icon={faUser} aria-hidden="true" className="w-4 shrink-0 text-sky-700" />{customer.profileAvailable === false ? "Không thể đọc hồ sơ" : customer.profileAvailable === undefined ? "Chưa tải được họ tên" : customer.fullName || "Chưa có họ tên"}</div><div className="flex items-center gap-2 text-sky-700"><FontAwesomeIcon icon={faIdCard} aria-hidden="true" className="w-4 shrink-0" /><span><span className="sr-only">Số giấy tờ: </span>{customer.identityRestricted ? "Chỉ Admin được xem" : customer.profileAvailable === false ? "Không thể đọc" : customer.identityNumber || "Chưa có giấy tờ"}</span></div><div className="flex items-center gap-2 text-sky-700"><FontAwesomeIcon icon={faEnvelope} aria-hidden="true" className="w-4 shrink-0" /><span className="break-all"><span className="sr-only">Email: </span>{customer.email || "Chưa có email"}</span></div><div className="flex items-center gap-2 text-sky-700"><FontAwesomeIcon icon={faPhone} aria-hidden="true" className="w-4 shrink-0" /><span><span className="sr-only">Số điện thoại: </span>{customer.phone || "Chưa có số điện thoại"}</span></div></div></td><td className="px-3 py-3">{registrationDate(customer.createdAtUtc)}</td><td className="px-3 py-3 text-center"><input type="checkbox" checked={customer.isActive} disabled={!!updating || !customer.version} onChange={() => void changeActivity(customer)} aria-label={`Tài khoản ${customer.userName || "khách hàng"} hoạt động`} className="h-4 w-4 accent-primary disabled:opacity-50" /></td><td className="px-3 py-3"><div className="flex items-center justify-center gap-2"><button type="button" aria-label={`Xem chi tiết ${customer.userName || "khách hàng"}`} title="Xem chi tiết" onClick={() => setSelectedCustomer(customer.id)} className="grid h-9 w-9 place-items-center rounded-lg border border-border text-primary hover:bg-primary/10"><FontAwesomeIcon icon={faEye} aria-hidden="true" /></button><button type="button" aria-label={`Xóa ${customer.userName || "khách hàng"}`} title="Xóa tài khoản" disabled={!!updating || !customer.version} onClick={() => void remove(customer)} className="grid h-9 w-9 place-items-center rounded-lg border border-destructive text-destructive hover:bg-destructive/10 disabled:opacity-50"><FontAwesomeIcon icon={faTrash} aria-hidden="true" /></button></div></td></tr>)}</tbody></table></div>}
      {data && <div className="flex flex-wrap items-center justify-between gap-3 text-sm"><span>Trang {data.page} / {Math.max(1, Math.ceil(data.total / data.pageSize))}</span><div className="flex gap-2"><button type="button" disabled={loading || page <= 1} onClick={() => changePage(page - 1)} className="rounded-lg border border-border px-3 py-2 disabled:opacity-50">Trang trước</button><button type="button" disabled={loading || page * data.pageSize >= data.total} onClick={() => changePage(page + 1)} className="rounded-lg border border-border px-3 py-2 disabled:opacity-50">Trang sau</button></div></div>}
    </section>
  </div>;
}
