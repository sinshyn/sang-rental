"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowsRotate, faPen, faTrash } from "@fortawesome/free-solid-svg-icons";
import { PageHeader } from "@/components/layout/page-header";
import { ApiError, apiRequest } from "@/services/api-client";
import { NotificationService } from "@/services/notification-service";
import { pagePermissions } from "@/config/page-permissions";

type Role = "Staff" | "Manager";
type Employee = { id: string; userName: string; email: string | null; role: Role; permissions: string[]; isActive: boolean; version: string };
type EmployeePage = { items: Employee[]; total: number; page: number; pageSize: number };
const permissions = [
  { value: "fleet.manage", label: "Quản lý đội xe" },
  { value: "fleet.approve", label: "Phê duyệt đội xe" },
  { value: "catalog.publish", label: "Công bố danh mục" },
];
const field = "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm";

export function EmployeeAccounts({ isAdmin }: { isAdmin: boolean }) {
  const [page, setPage] = useState(1);
  const [data, setData] = useState<EmployeePage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [name, setName] = useState(""); const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("Staff"); const [selected, setSelected] = useState<string[]>([]); const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false); const [formError, setFormError] = useState("");
  const submitLock = useRef(false);
  useEffect(() => {
    const controller = new AbortController();
    apiRequest<EmployeePage>(`/api/admin/employees?page=${page}`, { signal: controller.signal })
      .then(result => { if (!controller.signal.aborted) { setData(result); setError(""); } })
      .catch(err => { if (!controller.signal.aborted) { setData(null); setError(err instanceof ApiError && [401, 403].includes(err.status) ? "Bạn không có quyền quản lý nhân viên." : "Không thể tải danh sách nhân viên."); } })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [page, reload]);
  function refresh() { setLoading(true); setReload(value => value + 1); }
  function reset() { setEditing(null); setName(""); setEmail(""); setPassword(""); setRole("Staff"); setSelected([]); setActive(true); setFormError(""); }
  function edit(employee: Employee) { setEditing(employee); setName(employee.userName); setEmail(employee.email ?? ""); setPassword(""); setRole(employee.role); setSelected(employee.permissions); setActive(employee.isActive); setFormError(""); }
  async function remove(employee: Employee) {
    if (submitLock.current) return;
    submitLock.current = true;
    try {
      if (!await NotificationService.confirm(`Xóa tài khoản ${employee.userName}? Tài khoản này sẽ không thể đăng nhập.`)) return;
      setSaving(true);
      await apiRequest(`/api/admin/employees/${employee.id}`, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ version: employee.version }) });
      if (editing?.id === employee.id) reset();
      refresh();
      await NotificationService.success("Đã xóa tài khoản nhân viên.");
    } catch (err) {
      await NotificationService.error(err instanceof ApiError && err.status === 409 ? "Dữ liệu đã thay đổi. Vui lòng tải lại danh sách." : "Không thể xóa tài khoản. Vui lòng thử lại.");
    } finally { submitLock.current = false; setSaving(false); }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (submitLock.current) return;
    if (!name.trim()) { setFormError("Vui lòng nhập tên đăng nhập."); return; }
    if (!editing && (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password) || !/[^a-zA-Z0-9]/.test(password) || password.length < 12)) { setFormError("Mật khẩu phải có ít nhất 12 ký tự, gồm chữ hoa, chữ thường, số và ký tự đặc biệt."); return; }
    submitLock.current = true; setSaving(true); setFormError("");
    try {
      const body = { userName: name.trim(), email: email.trim() || null, role, permissions: selected, ...(editing ? { isActive: active, version: editing.version } : { password }) };
      await apiRequest(editing ? `/api/admin/employees/${editing.id}` : "/api/admin/employees", { method: editing ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      reset(); refresh(); await NotificationService.success(editing ? "Đã cập nhật tài khoản nhân viên." : "Đã tạo tài khoản nhân viên.");
    } catch (err) { setFormError(err instanceof ApiError && err.status === 409 ? "Dữ liệu đã thay đổi hoặc vai trò chưa sẵn sàng. Hãy tải lại danh sách." : "Không thể lưu. Kiểm tra tên đăng nhập, email và mật khẩu rồi thử lại."); }
    finally { submitLock.current = false; setSaving(false); }
  }
  return <div className="space-y-6"><PageHeader title="Nhân viên" description="Quản lý tài khoản nhân viên và quyền quản lý được cấp." />
    {isAdmin && <form onSubmit={event => void submit(event)} className="space-y-4 rounded-xl border border-border bg-card p-5">
      <h2 className="text-lg font-semibold">{editing ? "Chỉnh sửa nhân viên" : "Thêm nhân viên"}</h2>
      <div className="grid gap-4 sm:grid-cols-2"><label className="space-y-1 text-sm"><span>Tên đăng nhập</span><input className={field} value={name} onChange={e => setName(e.target.value)} maxLength={256} required autoComplete="off" /></label><label className="space-y-1 text-sm"><span>Email</span><input className={field} value={email} onChange={e => setEmail(e.target.value)} type="email" maxLength={254} /></label>
      {!editing && <label className="space-y-1 text-sm"><span>Mật khẩu</span><input className={field} value={password} onChange={e => setPassword(e.target.value)} type="password" autoComplete="new-password" maxLength={256} required /><span className="block text-xs text-muted-foreground">Ít nhất 12 ký tự, gồm chữ hoa, chữ thường, số và ký tự đặc biệt.</span></label>}
      <label className="space-y-1 text-sm"><span>Vai trò</span><select className={field} value={role} onChange={e => { const next = e.target.value as Role; setRole(next); if (next === "Staff") setSelected(current => current.filter(value => value.startsWith("page."))); }}><option value="Staff">Nhân viên</option><option value="Manager">Quản lý</option></select></label></div>
      <fieldset className="space-y-2 text-sm"><legend className="font-semibold">Trang được truy cập</legend>{pagePermissions.map(item => <label key={item.value} className="flex items-center gap-2"><input type="checkbox" checked={selected.includes(item.value)} onChange={e => setSelected(current => e.target.checked ? [...current, item.value] : current.filter(value => value !== item.value))} />{item.label}</label>)}</fieldset>
      {role === "Manager" && <fieldset className="space-y-2 text-sm"><legend className="font-semibold">Quyền được cấp</legend>{permissions.map(item => <label key={item.value} className="flex items-center gap-2"><input type="checkbox" checked={selected.includes(item.value)} onChange={e => setSelected(current => e.target.checked ? [...current, item.value] : current.filter(value => value !== item.value))} />{item.label}</label>)}</fieldset>}
      {editing && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={active} onChange={e => setActive(e.target.checked)} />Tài khoản đang hoạt động</label>}
      {formError && <p role="alert" className="text-sm text-destructive">{formError}</p>}
      <div className="flex gap-2"><button disabled={saving} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{saving ? "Đang lưu..." : editing ? "Lưu thay đổi" : "Tạo tài khoản"}</button>{editing && <button type="button" disabled={saving} onClick={reset} className="rounded-lg border border-border px-4 py-2 text-sm">Hủy chỉnh sửa</button>}</div>
    </form>}
    <section className="space-y-4 rounded-xl border border-border bg-card p-5"><div className="flex items-center justify-between"><h2 className="text-lg font-semibold">Danh sách nhân viên{data ? ` (${data.total})` : ""}</h2><button type="button" disabled={loading} onClick={refresh} aria-label="Tải lại" title="Tải lại" className="rounded-lg border border-border px-3 py-2 text-sm"><FontAwesomeIcon icon={faArrowsRotate} aria-hidden="true" /></button></div>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}{loading ? <p role="status">Đang tải...</p> : data?.items.length === 0 ? <p>Chưa có tài khoản nhân viên.</p> : <div className="overflow-x-auto rounded-xl border border-border"><table className="admin-data-table data-table w-full text-left text-sm"><thead><tr className="border-b border-border"><th className="p-3">Tài khoản</th><th className="p-3">Vai trò</th><th className="p-3">Trạng thái</th><th className="p-3">Thao tác</th></tr></thead><tbody>{data?.items.map(employee => <tr key={employee.id} className="border-b border-border"><td className="p-3"><span className="block font-medium">{employee.userName}</span><span className="text-muted-foreground">{employee.email}</span></td><td className="p-3">{employee.role === "Manager" ? "Quản lý" : "Nhân viên"}</td><td className="p-3">{employee.isActive ? "Hoạt động" : "Đã tắt"}</td><td className="p-3"><div className="flex items-center gap-2">{isAdmin && <button type="button" aria-label={`Chỉnh sửa ${employee.userName}`} title="Chỉnh sửa" onClick={() => edit(employee)} className="grid h-9 w-9 place-items-center rounded-lg border border-border text-primary hover:bg-primary/10"><FontAwesomeIcon icon={faPen} aria-hidden="true" /></button>}<button type="button" aria-label={`Xóa ${employee.userName}`} title="Xóa" disabled={saving} onClick={() => void remove(employee)} className="grid h-9 w-9 place-items-center rounded-lg border border-destructive text-destructive hover:bg-destructive/10 disabled:opacity-50"><FontAwesomeIcon icon={faTrash} aria-hidden="true" /></button></div></td></tr>)}</tbody></table></div>}
    {data && <div className="flex items-center justify-between text-sm"><span>Trang {data.page} / {Math.max(1, Math.ceil(data.total / data.pageSize))}</span><div className="flex gap-2"><button type="button" disabled={loading || page <= 1} onClick={() => { setLoading(true); setPage(page - 1); }} className="rounded-lg border border-border px-3 py-2 disabled:opacity-50">Trang trước</button><button type="button" disabled={loading || page * data.pageSize >= data.total} onClick={() => { setLoading(true); setPage(page + 1); }} className="rounded-lg border border-border px-3 py-2 disabled:opacity-50">Trang sau</button></div></div>}</section>
  </div>;
}
