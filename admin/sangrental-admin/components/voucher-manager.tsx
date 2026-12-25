"use client";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { apiRequest, ApiError } from "@/services/api-client";
import { NotificationService } from "@/services/notification-service";
import { Pagination } from "@/components/ui/pagination";
import { EditIcon } from "@/components/ui/edit-icon";
type Voucher = { id: string; code: string; groupName: string; eligibilityKind: string; discountPercent: string; minimumChargeableDays: string; vehicleCategoryId: string | null; vehicleModelId: string | null; isEnabled: boolean; isVisible: boolean; usageCount?: number; usageLimit: number | null; rowVersion: string };
const decimalInput = (value: string) => value === "" || !Number.isFinite(Number(value)) ? value : String(Number(value));
const normalizeDecimalOnBlur = (event: React.FocusEvent<HTMLInputElement>) => { event.currentTarget.value = decimalInput(event.currentTarget.value); };
type Data = { items: Voucher[]; categories: { id: string; code: string }[]; models: { id: string; name: string }[] };
function voucherSaveError(error: unknown): string {
  if (!(error instanceof ApiError)) return "Không thể kết nối hoặc chưa xác nhận được kết quả lưu. Hãy tải lại danh sách trước khi thử lại.";
  const code = typeof error.body === "object" && error.body !== null && "code" in error.body ? String(error.body.code) : "";
  if (code === "pricing.voucher_code_duplicate" || code === "resource.duplicate") return "Mã voucher đã tồn tại, kể cả mã đã xóa. Vui lòng dùng mã khác.";
  if (code === "pricing.invalid_voucher" || code === "request.invalid") return "Thông tin voucher không hợp lệ. Hãy kiểm tra mã, giá trị giảm, số ngày và giới hạn lượt dùng.";
  if (code === "pricing.scope_not_found") return "Phạm vi áp dụng không còn tồn tại. Hãy tải lại danh sách.";
  if (error.status === 401) return "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.";
  if (error.status === 403) return "Không có quyền lưu voucher hoặc phiên bảo mật đã hết hạn. Hãy tải lại trang và thử lại.";
  if (error.status === 412) return "Voucher đã thay đổi. Hãy tải lại danh sách trước khi sửa.";
  if (error.status === 503) return "Không thể kết nối cơ sở dữ liệu hoặc cấu trúc dữ liệu chưa sẵn sàng.";
  return `Không thể lưu voucher (HTTP ${error.status}${code ? `, mã ${code}` : ""}).`;
}
export function VoucherManager() {
  const [data, setData] = useState<Data | null>(null); const [selected, setSelected] = useState<Voucher | null>(null);
  const [scope, setScope] = useState("All"); const [error, setError] = useState(""); const [busy, setBusy] = useState(false); const lock = useRef(false);
  const [formOpen, setFormOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (formOpen) dialogRef.current?.showModal(); }, [formOpen]);
  const [page, setPage] = useState(1); const [pageSize, setPageSize] = useState(15);
  const load = useCallback(async () => { const result = await apiRequest<Data>("/api/admin/catalog/management/vouchers"); setData(result); setPage(current => Math.min(current, Math.max(1, Math.ceil(result.items.length / pageSize)))); }, [pageSize]);
  useEffect(() => { let active = true; apiRequest<Data>("/api/admin/catalog/management/vouchers").then(x => { if (active) setData(x); }).catch(() => { if (active) setError("Không thể tải voucher."); }); return () => { active = false; }; }, []);
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (lock.current) return; lock.current = true; setBusy(true); setError("");
    const form = new FormData(e.currentTarget); const val = (key: string) => String(form.get(key) ?? "").trim();
    const body = { code: val("code"), groupName: val("group"), kind: val("kind"), percent: val("percent"), minimumDays: val("days"), categoryId: scope === "Category" ? val("category") : null, modelId: scope === "Model" ? val("model") : null, enabled: form.has("enabled"), visible: form.has("visible"), usageLimit: val("usageLimit") === "" ? null : Number(val("usageLimit")) };
    try { await apiRequest(`/api/admin/catalog/management/vouchers${selected ? `/${selected.id}` : ""}`, { method: selected ? "PUT" : "POST", headers: { "Content-Type": "application/json", ...(selected ? { "If-Match": `"${selected.rowVersion}"` } : {}) }, body: JSON.stringify(body) }); setSelected(null); setScope("All"); setFormOpen(false); await load(); await NotificationService.success("Đã lưu voucher."); }
    catch (error) { setError(voucherSaveError(error)); }
    finally { lock.current = false; setBusy(false); }
  }
  async function remove(item: Voucher) {
    if (lock.current || !await NotificationService.confirm(`Xóa voucher ${item.code}? Mã sẽ ngừng sử dụng và lịch sử được giữ lại.`)) return;
    if (lock.current) return;
    lock.current = true; setBusy(true); setError("");
    try {
      await apiRequest(`/api/admin/catalog/management/vouchers/${item.id}`, { method: "DELETE", headers: { "If-Match": `"${item.rowVersion}"` } });
      if (selected?.id === item.id) { setSelected(null); setFormOpen(false); }
      await load(); await NotificationService.success("Đã xóa voucher khỏi danh sách.");
    } catch (error) {
      await NotificationService.error(error instanceof ApiError && error.status === 412 ? "Voucher đã thay đổi. Hãy tải lại danh sách trước khi thử lại." : "Chưa thể xác nhận việc xóa. Hãy tải lại danh sách để kiểm tra.");
    } finally { lock.current = false; setBusy(false); }
  }
  return <div className="space-y-5"><PageHeader title="Voucher" /><Card><CardContent><p className="mb-3 text-sm">Mỗi nhóm chỉ chọn một mã; điều kiện khách cũ và thanh toán online cần được hệ thống xác minh.</p>{error && <p role="alert" className="text-destructive">{error}</p>}{!data && !error && <p>Đang tải...</p>}{data && <><VoucherTable onDelete={remove} busy={busy} data={data} page={page} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={size => { setPageSize(size); setPage(1); }} onCreate={() => { setError(""); setSelected(null); setScope("All"); setFormOpen(true); }} onEdit={item => { setError(""); setSelected(item); setScope(item.vehicleModelId ? "Model" : item.vehicleCategoryId ? "Category" : "All"); setFormOpen(true); }} />{formOpen && <dialog ref={dialogRef} aria-labelledby="voucher-dialog-title" onCancel={event => { if (busy) event.preventDefault(); else setFormOpen(false); }} onClick={event => { if (event.target === event.currentTarget && !busy) setFormOpen(false); }} className="m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-xl border border-border bg-card p-6 text-foreground shadow-modal backdrop:bg-black/50"><form key={selected?.id ?? "new"} onSubmit={save} className="space-y-5"><div className="flex items-center justify-between"><h2 id="voucher-dialog-title" className="text-lg font-semibold">{selected ? "Sửa voucher" : "Tạo voucher mới"}</h2><button type="button" aria-label="Đóng" disabled={busy} onClick={() => setFormOpen(false)} className="rounded-md px-2 text-xl text-muted-foreground hover:text-foreground">×</button></div>{error && <p role="alert" className="text-sm text-destructive">{error}</p>}<div className="grid grid-cols-1 gap-4 sm:grid-cols-2"><Input label="Mã voucher" name="code" required maxLength={64} defaultValue={selected?.code} /><Input label="Loại voucher" name="group" required maxLength={100} defaultValue={selected?.groupName} /><Select label="Điều kiện bổ sung" name="kind" defaultValue={selected?.eligibilityKind ?? "Duration"}><option value="Duration">Thời gian thuê</option><option value="ReturningCustomer">Khách đã thanh toán trước đây</option><option value="OnlinePayment">Thanh toán online</option></Select><Input label="Giảm (%)" name="percent" type="number" min="0" max="100" step="0.01" required defaultValue={decimalInput(selected?.discountPercent ?? "0")} onBlur={normalizeDecimalOnBlur} /><Input label="Giới hạn lượt dùng (để trống = không giới hạn)" name="usageLimit" type="number" min="1" max="2147483647" step="1" defaultValue={selected?.usageLimit ?? ""} /><Input label="Số ngày tính tiền tối thiểu" name="days" type="number" min="0" step="0.01" required defaultValue={decimalInput(selected?.minimumChargeableDays ?? "0")} onBlur={normalizeDecimalOnBlur} /><Select label="Phạm vi" value={scope} onChange={e => setScope(e.target.value)}><option value="All">Tất cả mẫu</option><option value="Category">Một phân loại</option><option value="Model">Một mẫu xe</option></Select>{scope === "Category" && <Select label="Phân loại" name="category" required defaultValue={selected?.vehicleCategoryId ?? ""}><option value="">Chọn phân loại</option>{data.categories.map(c => <option key={c.id} value={c.id}>{c.code}</option>)}</Select>}{scope === "Model" && <Select label="Mẫu xe" name="model" required defaultValue={selected?.vehicleModelId ?? ""}><option value="">Chọn mẫu xe</option>{data.models.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</Select>}<label className="flex flex-col items-start gap-2 text-sm"><span>Trạng thái kích hoạt</span><span className="relative inline-flex cursor-pointer items-center"><input type="checkbox" role="switch" name="enabled" defaultChecked={selected?.isEnabled} className="peer sr-only" /><span aria-hidden="true" className="relative flex h-7 w-16 items-center justify-end rounded-full bg-muted-foreground/50 px-2 text-xs font-semibold text-white transition-colors peer-checked:bg-success peer-checked:text-transparent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary"><span>Tắt</span></span><span aria-hidden="true" className="pointer-events-none absolute left-1 top-1 h-5 w-5 rounded-full bg-white shadow-sm transition-transform peer-checked:translate-x-9" /><span aria-hidden="true" className="pointer-events-none absolute left-2 text-xs font-semibold text-white opacity-0 peer-checked:opacity-100">Bật</span></span></label><label className="flex gap-2 text-sm"><input type="checkbox" name="visible" defaultChecked={selected?.isVisible} />Hiển thị mã cho khách</label></div><div className="flex justify-end gap-2"><Button type="button" variant="outline" disabled={busy} onClick={() => setFormOpen(false)}>Hủy</Button><Button type="submit" isLoading={busy}>Lưu voucher</Button></div></form></dialog>}</>}</CardContent></Card></div>;
}

function VoucherTable({ data, page, pageSize, onPageChange, onPageSizeChange, onCreate, onEdit, onDelete, busy }: {
  data: Data; page: number; pageSize: number; onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void; onCreate: () => void; onEdit: (item: Voucher) => void; onDelete: (item: Voucher) => void; busy: boolean;
}) {
  const items = data.items.slice((page - 1) * pageSize, page * pageSize);
  const cell = "whitespace-nowrap border-b border-border px-4 py-4 text-sm";
  return <div className="mb-5">
    <div className="mb-4 flex justify-end"><Button type="button" onClick={onCreate}>Tạo voucher mới</Button></div>
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="data-table w-full text-left">
        <thead className="bg-muted/50 text-xs font-semibold text-foreground"><tr>
          <th scope="col" className={cell}>Mã &amp; nhóm voucher</th><th scope="col" className={cell}>Giá trị giảm</th>
          <th scope="col" className={cell}>Điều kiện áp dụng</th><th scope="col" className={cell}>Lượt dùng</th>
          <th scope="col" className={cell}>Thời hạn</th><th scope="col" className={cell}>Trạng thái</th><th scope="col" className={cell}>Thao tác</th>
        </tr></thead>
        <tbody>{items.map(item => <tr key={item.id} className="hover:bg-muted/30">
          <td className={cell}><span className="inline-block rounded-md border border-primary/20 bg-primary/10 px-2 py-1 font-semibold text-primary">{item.code}</span><div className="mt-1 text-foreground">{item.groupName}</div></td>
          <td className={`${cell} font-semibold text-destructive`}>{Number(item.discountPercent).toLocaleString("vi-VN", { maximumFractionDigits: 2 })}%</td>
          <td className={cell}><div>Tối thiểu {Number(item.minimumChargeableDays).toLocaleString("vi-VN", { maximumFractionDigits: 2 })} ngày tính tiền</div><div className="mt-1 text-xs text-muted-foreground">{item.eligibilityKind === "ReturningCustomer" ? "Khách đã thanh toán trước đây" : item.eligibilityKind === "OnlinePayment" ? "Thanh toán online" : item.eligibilityKind === "Duration" ? "Thời gian thuê" : item.eligibilityKind}</div></td>
          <td className={`${cell} text-muted-foreground`}>{item.usageCount ?? "—"}{item.usageLimit != null ? ` / ${item.usageLimit}` : ""}</td>
          <td className={`${cell} text-muted-foreground`}><span title="Chưa có dữ liệu thời hạn">—</span></td>
          <td className={cell}><span className={item.isEnabled ? "font-medium text-success" : "text-muted-foreground"}>{item.isEnabled ? "Hoạt động" : "Ngừng hoạt động"}</span><div className="mt-1 text-xs text-muted-foreground">{item.isVisible ? "Hiển thị cho khách" : "Ẩn với khách"}</div></td>
          <td className={cell}><div className="flex gap-2"><button type="button" aria-label={`Sửa voucher ${item.code}`} title="Sửa voucher" disabled={busy} onClick={() => onEdit(item)} className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50"><EditIcon /></button><button type="button" aria-label={`Xóa voucher ${item.code}`} title="Xóa voucher" disabled={busy} onClick={() => void onDelete(item)} className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-destructive text-destructive hover:bg-destructive/10 focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg></button></div></td>
        </tr>)}{items.length === 0 && <tr><td colSpan={7} className="px-4 py-8 text-center text-sm text-muted-foreground">Chưa có voucher.</td></tr>}</tbody>
      </table>
    </div>
    <Pagination page={page} pageSize={pageSize} hasNext={page * pageSize < data.items.length} onPageChange={onPageChange} onPageSizeChange={onPageSizeChange} />
  </div>;
}
