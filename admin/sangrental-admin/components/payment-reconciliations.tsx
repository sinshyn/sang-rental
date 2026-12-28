"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Pagination } from "@/components/ui/pagination";
import { apiRequest, ApiError } from "@/services/api-client";
import { NotificationService } from "@/services/notification-service";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type Item = { id: string; bookingId: string | null; amount: number; reconciliationReason: string | null;
  receivedAtUtc: string; paymentReference: string | null; customerName: string | null; phone: string | null; status: string; sequence: number };
type Result = { items: Item[]; hasNext: boolean };
type History = { sequence: number; status: string; note: string; actorReference: string; occurredAtUtc: string };
type PendingUpdate = { requestId: string; expectedSequence: number; status: string; note: string };
const states: Record<string, string> = { Open: "Chưa xử lý", InProgress: "Đang xử lý", Handled: "Đã ghi nhận xử lý", Reopened: "Mở lại" };
const reasons: Record<string, string> = { unknown_reference: "Không tìm thấy mã thanh toán", not_incoming: "Không phải giao dịch tiền vào",
  account_mismatch: "Sai tài khoản nhận", amount_mismatch: "Sai số tiền", already_confirmed: "Đơn đã có giao dịch xác nhận",
  hold_not_active: "Giữ chỗ không còn hiệu lực", hold_expired: "Thanh toán sau thời gian giữ chỗ",
  vehicle_unavailable: "Xe không còn khả dụng", maintenance_conflict: "Trùng lịch bảo trì" };

export function PaymentReconciliations() {
  const [page, setPage] = useState(1); const [pageSize, setPageSize] = useState(15);
  const [result, setResult] = useState<Result | null>(null); const [error, setError] = useState("");
  const [selected, setSelected] = useState<Item | null>(null); const [history, setHistory] = useState<History[] | null>(null);
  const [status, setStatus] = useState("InProgress"); const [note, setNote] = useState("");
  const [pending, setPending] = useState<PendingUpdate | null>(null); const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => { let active = true; apiRequest<Result>(`/api/admin/payment-reconciliations?page=${page}&pageSize=${pageSize}`)
    .then(data => { if (active) { setResult(data); setError(""); } })
    .catch(() => { if (active) { setResult(null); setError("Không thể tải giao dịch cần đối soát."); } });
    return () => { active = false; }; }, [page, pageSize, revision]);
  async function open(item: Item) {
    setSelected(item); setHistory(null); setNote(""); setPending(null);
    setStatus(item.status === "Handled" ? "Reopened" : "InProgress");
    try { setHistory(await apiRequest<History[]>(`/api/admin/payment-reconciliations/${item.id}/history`)); }
    catch { await NotificationService.error("Không thể tải lịch sử đối soát."); }
  }
  async function save() {
    if (!selected || busy) return;
    if (!pending && !note.trim()) { await NotificationService.warning("Vui lòng nhập nội dung xử lý."); return; }
    if (!pending && !await NotificationService.confirm("Ghi nhận nội dung xử lý này vào lịch sử đối soát?")) return;
    const update = pending ?? { requestId: crypto.randomUUID(), expectedSequence: selected.sequence, status, note: note.trim() };
    setPending(update); setBusy(true);
    try {
      await apiRequest<void>(`/api/admin/payment-reconciliations/${selected.id}/history`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(update) });
      setPending(null); setSelected(null); setRevision(value => value + 1);
      await NotificationService.success("Đã ghi nhận lịch sử xử lý.");
    } catch (e) {
      if (e instanceof ApiError && e.status >= 400 && e.status < 500) {
        setPending(null);
        await NotificationService.error(e.status === 409 ? "Dữ liệu đã thay đổi. Hãy tải lại danh sách và kiểm tra lịch sử trước khi thao tác lại." : "Không thể lưu. Hãy kiểm tra quyền và nội dung xử lý.");
        if (e.status === 409) { setSelected(null); setRevision(value => value + 1); }
      } else await NotificationService.error("Chưa xác định được kết quả. Hãy thử lại cùng yêu cầu để tránh ghi trùng.");
    } finally { setBusy(false); }
  }
  return <div className="space-y-5"><PageHeader title="Giao dịch cần đối soát" /><Card><CardContent>
    <p className="mb-4 text-sm text-muted-foreground">Ghi nhận tiến độ và kết quả kiểm tra. Việc cập nhật lịch sử không xác nhận thanh toán, hoàn tiền hoặc thay đổi đơn.</p>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {result && <><div className="overflow-x-auto rounded-xl border border-border"><table className="admin-data-table data-table w-full text-left text-sm"><thead><tr>
      <th>Mã giao dịch SePay</th><th>Khách hàng</th><th>Mã thanh toán</th><th>Số tiền</th><th>Lý do</th><th>Thời gian nhận</th><th>Trạng thái xử lý</th><th>Thao tác</th>
    </tr></thead><tbody>{result.items.map(item => <tr key={item.id}><td>{String(item.id)}</td><td>{item.customerName ?? "—"}{item.phone && <div><a href={`tel:${item.phone}`} className="text-primary">{item.phone}</a></div>}</td>
      <td>{item.paymentReference ?? "—"}</td><td>{new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(item.amount)}</td>
      <td>{reasons[item.reconciliationReason ?? ""] ?? "Cần kiểm tra"}</td><td>{new Date(item.receivedAtUtc.endsWith("Z") ? item.receivedAtUtc : `${item.receivedAtUtc}Z`).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}</td>
      <td>{states[item.status] ?? "Cần kiểm tra"}</td><td><button type="button" disabled={busy || !!pending} onClick={() => void open(item)} className="text-primary underline disabled:opacity-50">Xử lý</button></td></tr>)}</tbody></table></div>
      {result.items.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">Chưa có giao dịch cần đối soát.</p>}
      <Pagination page={page} pageSize={pageSize} hasNext={result.hasNext} onPageChange={setPage} onPageSizeChange={size => { setPageSize(size); setPage(1); }} /></>}
    {selected && <section className="mt-6 space-y-4 border-t border-border pt-5" aria-label="Xử lý đối soát">
      <h2 className="text-lg font-semibold">Giao dịch {selected.id}</h2>
      <p className="text-sm text-muted-foreground">Lịch sử gần nhất (tối đa 100 mục). Không ghi thông tin nhạy cảm hoặc dữ liệu ngân hàng vào nội dung xử lý.</p>
      {history === null ? <p>Đang tải lịch sử…</p> : history.length === 0 ? <p>Chưa có lịch sử xử lý.</p> : <ol className="space-y-2">{history.map(event => <li key={event.sequence} className="rounded-lg border border-border p-3 text-sm"><strong>{states[event.status] ?? event.status}</strong> · {event.actorReference} · {new Date(event.occurredAtUtc.endsWith("Z") ? event.occurredAtUtc : `${event.occurredAtUtc}Z`).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}<p className="whitespace-pre-wrap">{event.note}</p></li>)}</ol>}
      <Select label="Trạng thái xử lý" value={status} disabled={busy || !!pending} onChange={event => setStatus(event.target.value)}>{selected.status === "Handled" ? <option value="Reopened">Mở lại để xử lý</option> : <><option value="InProgress">Đang xử lý</option><option value="Handled">Đã ghi nhận xử lý</option></>}</Select>
      <Textarea label="Nội dung xử lý" value={note} maxLength={1000} disabled={busy || !!pending} onChange={event => setNote(event.target.value)} />
      <div className="flex gap-3"><button type="button" onClick={() => void save()} disabled={busy || history === null} className="rounded-lg bg-primary px-4 py-2 text-primary-foreground disabled:opacity-50">{pending ? "Thử lại yêu cầu" : "Lưu xử lý"}</button><button type="button" disabled={busy || !!pending} onClick={() => setSelected(null)} className="rounded-lg border border-border px-4 py-2 disabled:opacity-50">Đóng</button></div>
    </section>}
  </CardContent></Card></div>;
}
