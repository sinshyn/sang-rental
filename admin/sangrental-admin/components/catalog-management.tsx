"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { apiRequest, ApiError } from "@/services/api-client";
import { NotificationService } from "@/services/notification-service";
import { PageHeader } from "@/components/layout/page-header";
import Link from "next/link";

type Item = { id: string; code: string; name: string; family?: string; status: string; rowVersion: string };
type Listing = { items: Item[]; hasNext: boolean; page: number };
function errorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return "Không thể kết nối. Vui lòng thử lại.";
  const code = typeof error.body === "object" && error.body !== null && "code" in error.body ? String(error.body.code) : "";
  const messages: Record<string, string> = {
    "catalog.category_code_duplicate": "Mã được tạo từ tên đã tồn tại. Vui lòng chọn tên khác.",
    "catalog.brand_code_duplicate": "Mã được tạo từ tên đã tồn tại. Vui lòng chọn tên khác.",
    "catalog.brand_name_duplicate": "Tên hãng đã tồn tại.",
    "catalog.category_in_use": "Phân loại đang có mẫu xe; không thể xóa hoặc đổi loại phương tiện.",
    "catalog.brand_in_use": "Hãng đang có mẫu xe; không thể xóa.",
    "catalog.category_not_draft": "Chỉ có thể xóa phân loại ở trạng thái tạm dừng.",
    "auth.csrf_invalid": "Phiên xác thực không hợp lệ. Vui lòng tải lại trang.",
  };
  if (messages[code]) return messages[code];
  if (error.status === 412) return "Dữ liệu đã thay đổi. Vui lòng tải lại trang.";
  if (error.status === 401) return "Phiên đăng nhập đã hết hạn.";
  if (error.status === 403) return "Tài khoản không có quyền thực hiện thao tác.";
  return "Không thể xử lý. Vui lòng kiểm tra dữ liệu và thử lại.";
}
export function CatalogManagement({ kind }: { kind: "categories" | "brands" }) {
  const isCategory = kind === "categories";
  const title = isCategory ? "Loại xe" : "Hãng xe";
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [familyFilter, setFamilyFilter] = useState("");
  const [sort, setSort] = useState("");
  const [listing, setListing] = useState<Listing | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");
  const [family, setFamily] = useState("Motorcycle");
  const [isActive, setIsActive] = useState(false);
  const [editing, setEditing] = useState<Item | null>(null);
  const params = new URLSearchParams({ page: String(page) });
  if (search.trim()) params.set("q", search.trim());
  if (statusFilter) params.set("status", statusFilter);
  if (isCategory && familyFilter) params.set("family", familyFilter);
  if (sort) params.set("sort", sort);
  const endpoint = `/api/admin/catalog/management/${kind}?${params}`;
  const load = useCallback(async () => {
    try { const result = await apiRequest<Listing>(endpoint); setListing(result); setError(""); }
    catch { setListing(null); setError("Không thể tải dữ liệu. Vui lòng thử lại."); }
  }, [endpoint]);
  useEffect(() => {
    let active = true;
    apiRequest<Listing>(endpoint)
      .then(result => { if (active) { setListing(result); setError(""); } })
      .catch(() => { if (active) { setListing(null); setError("Không thể tải dữ liệu. Vui lòng thử lại."); } });
    return () => { active = false; };
  }, [endpoint]);
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true);
    try {
      const body = editing ? (isCategory ? { name, family } : { name }) : (isCategory ? { nameVi: name, vehicleFamilyCode: family, isActive } : { displayName: name });
      await apiRequest(editing ? `/api/admin/catalog/management/${kind}/${editing.id}` : `/api/admin/catalog/${kind}`, { method: editing ? "PUT" : "POST", headers: { "Content-Type": "application/json", ...(editing ? { "If-Match": `"${editing.rowVersion}"` } : {}) }, body: JSON.stringify(body) });
      setEditing(null); setName(""); await load(); await NotificationService.success("Đã lưu thay đổi.");
    } catch (error) { await NotificationService.error(errorMessage(error)); }
    finally { setBusy(false); }
  }
  async function remove(item: Item) {
    if (!await NotificationService.confirm(`Xóa ${item.name}?`)) return;
    setBusy(true);
    try { await apiRequest(isCategory ? `/api/admin/catalog/management/categories/${item.id}` : `/api/admin/catalog/brands/${item.id}`, { method: "DELETE", headers: { "If-Match": `"${item.rowVersion}"` } }); await load(); await NotificationService.success("Đã xử lý yêu cầu."); }
    catch (error) { await NotificationService.error(errorMessage(error)); }
    finally { setBusy(false); }
  }
  async function changeStatus(item: Item, status: string) {
    if (status === item.status) return;
    setBusy(true);
    try {
      await apiRequest(`/api/admin/catalog/categories/${item.id}/status`, { method: "PUT", headers: { "Content-Type": "application/json", "If-Match": `"${item.rowVersion}"` }, body: JSON.stringify({ status }) });
      await load();
      await NotificationService.success("Đã cập nhật trạng thái.");
    } catch (error) { await NotificationService.error(errorMessage(error)); }
    finally { setBusy(false); }
  }
  return <div className="space-y-5"><PageHeader title={title} /><Card><CardContent><form onSubmit={save} className="flex flex-wrap items-end gap-3"><Input label={editing ? `Sửa tên ${title.toLowerCase()}` : `Tên ${title.toLowerCase()}`} value={name} onChange={e => setName(e.target.value)} required maxLength={160} />{isCategory && <Select label="Loại phương tiện" value={family} onChange={e => setFamily(e.target.value)}><option value="Motorcycle">Xe máy</option><option value="Car">Ô tô</option></Select>}{isCategory && !editing && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={isActive} onChange={e => setIsActive(e.target.checked)} /> Đưa vào hoạt động / hiển thị</label>}<Button type="submit" disabled={busy}>{editing ? "Lưu" : "Thêm"}</Button>{editing && <Button type="button" variant="outline" onClick={() => { setEditing(null); setName(""); }}>Hủy</Button>}</form></CardContent></Card><Card><CardContent><div className="flex flex-wrap items-end gap-3"><Input label="Tìm theo tên hoặc mã" maxLength={160} value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} /><Select label="Sắp xếp" value={sort} onChange={e => { setSort(e.target.value); setPage(1); }}><option value="">Thứ tự tạo</option><option value="name">Tên</option><option value="code">Mã</option></Select><Select label="Lọc trạng thái" value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }}><option value="">Tất cả</option><option value="Active">Đang hoạt động</option>{isCategory ? <><option value="Paused">Tạm dừng</option><option value="Discontinued">Ngưng hoạt động</option></> : <option value="Retired">Dừng hoạt động</option>}</Select>{isCategory && <Select label="Lọc loại phương tiện" value={familyFilter} onChange={e => { setFamilyFilter(e.target.value); setPage(1); }}><option value="">Tất cả</option><option value="Motorcycle">Xe máy</option><option value="Car">Ô tô</option></Select>}</div></CardContent></Card><Card><CardContent>{error && <p role="alert">{error}</p>}{!listing && !error && <p>Đang tải...</p>}{listing && <><div className="overflow-x-auto"><table className="data-table w-full text-left text-sm"><thead><tr><th>Mã</th><th>Tên</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>{listing.items.map(item => <tr key={item.id}><td>{item.code}</td><td>{item.name}</td><td>{isCategory ? <Select aria-label={`Trạng thái ${item.name}`} value={item.status} disabled={busy} onChange={e => void changeStatus(item, e.target.value)}><option value="Active">Đang hoạt động</option><option value="Paused">Tạm dừng</option><option value="Discontinued">Ngưng hoạt động</option></Select> : item.status === "Active" ? "Đang hoạt động" : "Dừng hoạt động"}</td><td className="flex gap-2">{isCategory && <Link href={`/catalog/categories/${item.id}/publication`} className="text-primary underline">Kiểm duyệt</Link>}<Button type="button" variant="outline" disabled={busy || (!isCategory && item.status !== "Active")} onClick={() => { setEditing(item); setName(item.name); setFamily(item.family ?? "Motorcycle"); }}>Sửa</Button><Button type="button" variant="outline" disabled={busy} onClick={() => void remove(item)}>Xóa</Button></td></tr>)}</tbody></table></div>{listing.items.length === 0 && <p>Chưa có dữ liệu.</p>}<div className="mt-4 flex items-center gap-3"><Button variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Trước</Button><span>Trang {page}</span><Button variant="outline" disabled={!listing.hasNext} onClick={() => setPage(page + 1)}>Tiếp</Button></div></>}</CardContent></Card></div>;
}
