"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { EditIcon } from "@/components/ui/edit-icon";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { apiRequest, ApiError } from "@/services/api-client";
import { NotificationService } from "@/services/notification-service";
import { PageHeader } from "@/components/layout/page-header";
import Image from "next/image";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPlus } from "@fortawesome/free-solid-svg-icons";

type Item = { id: string; code: string; name: string; family?: string; logoUrl?: string | null; status: string; rowVersion: string };
function CatalogStatus({ item, busy, isCategory, onChange }: { item: Item; busy: boolean; isCategory: boolean; onChange: (status: string) => void }) {
  const active = item.status === "Active";
  const paused = item.status === "Paused";
  const label = active ? "Đang hoạt động" : paused ? "Tạm dừng" : isCategory ? "Ngưng hoạt động" : "Dừng hoạt động";
  return <div className={`relative inline-flex h-9 items-center gap-2 rounded-full px-3 text-sm font-medium focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary ${active ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200" : paused ? "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200" : "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200"} ${busy ? "opacity-50" : ""}`}><span aria-hidden="true" className="whitespace-nowrap">{label}</span><svg aria-hidden="true" viewBox="0 0 448 512" className="h-3 w-3 shrink-0" fill="currentColor"><path d="M201.4 374.6c12.5 12.5 32.8 12.5 45.3 0l192-192c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0L224 306.7 54.6 137.4c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3l192 192z" /></svg><select aria-label={`Trạng thái ${item.name}`} value={item.status} disabled={busy} onChange={event => onChange(event.target.value)} className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"><option className="bg-white text-emerald-800" value="Active">Đang hoạt động</option>{isCategory ? <><option className="bg-white text-amber-700" value="Paused">Tạm dừng</option><option className="bg-white text-gray-600" value="Discontinued">Ngưng hoạt động</option></> : <option className="bg-white text-gray-600" value="Retired">Dừng hoạt động</option>}</select></div>;
}
type Listing = { items: Item[]; hasNext: boolean; page: number };
function BrandLogoInput({ preview, busy, onSelect, onRemove }: { preview: string; busy: boolean; onSelect: (file: File) => void; onRemove: () => void }) {
  return <div className="flex items-end gap-2"><div className="space-y-1"><p className="text-sm font-medium">Logo hãng xe</p><label className={`flex h-16 w-16 items-center justify-center overflow-hidden rounded-lg border-2 border-dashed border-input bg-muted/30 text-muted-foreground focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary ${busy ? "cursor-not-allowed opacity-50" : "cursor-pointer hover:border-primary hover:text-primary"}`}><input type="file" accept="image/jpeg,image/png,image/webp" aria-label={preview ? "Thay logo hãng xe" : "Thêm logo hãng xe"} className="sr-only" disabled={busy} onChange={event => { const file = event.target.files?.[0]; event.target.value = ""; if (file) onSelect(file); }} />{preview ? <Image src={preview} alt="Logo hãng xe" width={64} height={64} unoptimized className="h-full w-full object-contain" /> : <FontAwesomeIcon icon={faPlus} aria-hidden="true" className="h-5 w-5" />}</label></div>{preview && <Button type="button" variant="outline" disabled={busy} onClick={onRemove}>Xóa logo</Button>}</div>;
}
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
  const [pageSize, setPageSize] = useState(15);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [familyFilter, setFamilyFilter] = useState("");
  const [listing, setListing] = useState<Listing | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");
  const [family, setFamily] = useState("Motorcycle");
  const [editing, setEditing] = useState<Item | null>(null);
  const [logoUrl, setLogoUrl] = useState("");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState("");
  useEffect(() => {
    if (!logoFile) return;
    const reader = new FileReader();
    reader.onload = () => setLogoPreview(typeof reader.result === "string" ? reader.result : "");
    reader.readAsDataURL(logoFile);
    return () => { reader.onload = null; reader.abort(); };
  }, [logoFile]);
  const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  if (search.trim()) params.set("q", search.trim());
  if (statusFilter) params.set("status", statusFilter);
  if (isCategory && familyFilter) params.set("family", familyFilter);
  const endpoint = `/api/admin/catalog/management/${kind}?${params}`;
  const load = useCallback(async () => {
    try { const result = await apiRequest<Listing>(endpoint); if (result.items.length === 0 && page > 1) { setPage(current => current - 1); return; } setListing(result); setError(""); }
    catch { setListing(null); setError("Không thể tải dữ liệu. Vui lòng thử lại."); }
  }, [endpoint, page]);
  useEffect(() => {
    let active = true;
    apiRequest<Listing>(endpoint)
      .then(result => { if (active) { if (result.items.length === 0 && page > 1) { setPage(current => current - 1); return; } setListing(result); setError(""); } })
      .catch(() => { if (active) { setListing(null); setError("Không thể tải dữ liệu. Vui lòng thử lại."); } });
    return () => { active = false; };
  }, [endpoint, page]);
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!isCategory && logoFile && listing?.items.some(item => !("logoUrl" in item))) {
      await NotificationService.error("Backend hiện tại chưa hỗ trợ lưu logo hãng xe. Cần cập nhật backend và database trước khi lưu logo.");
      return;
    }
    setBusy(true);
    try {
      let savedLogoUrl = logoUrl;
      if (!isCategory && logoFile) {
        const data = new FormData(); data.set("upload", logoFile);
        const uploaded = await apiRequest<{ url: string }>("/api/admin/system-settings/logo", { method: "POST", body: data });
        savedLogoUrl = uploaded.url;
      }
      const body = editing ? (isCategory ? { name, family } : { name, logoUrl: savedLogoUrl }) : (isCategory ? { nameVi: name, vehicleFamilyCode: family, isActive: true } : { displayName: name, logoUrl: savedLogoUrl });
      await apiRequest(editing ? `/api/admin/catalog/management/${kind}/${editing.id}` : `/api/admin/catalog/${kind}`, { method: editing ? "PUT" : "POST", headers: { "Content-Type": "application/json", ...(editing ? { "If-Match": `"${editing.rowVersion}"` } : {}) }, body: JSON.stringify(body) });
      setEditing(null); setName(""); setLogoUrl(""); setLogoFile(null); await load(); await NotificationService.success("Đã lưu thay đổi.");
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
    if (!isCategory && status === "Retired" && !await NotificationService.confirm(`Dừng hoạt động hãng ${item.name}? Các mẫu xe thuộc hãng sẽ không hiển thị trên website khi hãng ngừng hoạt động.`)) return;
    setBusy(true);
    try {
      await apiRequest(isCategory ? `/api/admin/catalog/categories/${item.id}/status` : `/api/admin/catalog/management/brands/${item.id}/status`, { method: "PUT", headers: { "Content-Type": "application/json", "If-Match": `"${item.rowVersion}"` }, body: JSON.stringify({ status }) });
      await load();
      await NotificationService.success("Đã cập nhật trạng thái.");
    } catch (error) { await NotificationService.error(error instanceof ApiError && error.status === 404 && !isCategory ? "Không tìm thấy API đổi trạng thái. Vui lòng cập nhật và khởi động lại backend." : errorMessage(error)); }
    finally { setBusy(false); }
  }
  return <div className="space-y-5"><PageHeader title={title} /><Card><CardContent><form onSubmit={save} className="flex flex-wrap items-end gap-3"><Input label={editing ? `Sửa tên ${title.toLowerCase()}` : `Tên ${title.toLowerCase()}`} value={name} onChange={e => setName(e.target.value)} required maxLength={160} />{isCategory && <Select label="Loại phương tiện" value={family} onChange={e => setFamily(e.target.value)}><option value="Motorcycle">Xe máy</option><option value="Car">Ô tô</option></Select>}{!isCategory && <BrandLogoInput preview={logoFile ? logoPreview : logoUrl} busy={busy} onSelect={setLogoFile} onRemove={() => { setLogoFile(null); setLogoUrl(""); }} />}<Button type="submit" disabled={busy}>{editing ? "Lưu" : "Thêm"}</Button>{editing && <Button type="button" variant="outline" onClick={() => { setEditing(null); setName(""); setLogoUrl(""); setLogoFile(null); }}>Hủy</Button>}</form></CardContent></Card><Card><CardContent><div className="flex flex-wrap items-end gap-3"><Input label="Tìm theo tên hoặc mã" maxLength={160} value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} /><Select label="Lọc trạng thái" value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }}><option value="">Tất cả</option><option value="Active">Đang hoạt động</option>{isCategory ? <><option value="Paused">Tạm dừng</option><option value="Discontinued">Ngưng hoạt động</option></> : <option value="Retired">Dừng hoạt động</option>}</Select>{isCategory && <Select label="Lọc loại phương tiện" value={familyFilter} onChange={e => { setFamilyFilter(e.target.value); setPage(1); }}><option value="">Tất cả</option><option value="Motorcycle">Xe máy</option><option value="Car">Ô tô</option></Select>}</div></CardContent></Card><Card><CardContent>{error && <p role="alert">{error}</p>}{!listing && !error && <p>Đang tải...</p>}{listing && <><div className="overflow-x-auto rounded-xl border border-border"><table className={isCategory ? "admin-data-table data-table w-full min-w-[650px] text-left text-sm" : "admin-data-table data-table w-full text-left text-sm"}><thead><tr className="border-b border-border"><th className="p-3">Mã</th><th className="p-3">Tên</th>{!isCategory && <th className="p-3">Logo</th>}<th className="p-3 text-center">Trạng thái</th><th className="p-3 text-center">Thao tác</th></tr></thead><tbody>{listing.items.map(item => <tr key={item.id} className="border-b border-border hover:bg-muted/30"><td className="p-3">{item.code}</td><td className="p-3 font-medium">{item.name}</td>{!isCategory && <td className="p-3">{item.logoUrl ? <Image src={item.logoUrl} alt={`Logo ${item.name}`} width={64} height={40} unoptimized className="h-10 w-16 rounded object-contain" /> : <span className="text-muted-foreground">{item.logoUrl === undefined ? "Backend chưa hỗ trợ logo" : "Chưa có logo"}</span>}</td>}<td className="p-3 text-center"><CatalogStatus item={item} busy={busy} isCategory={isCategory} onChange={status => void changeStatus(item, status)} /></td><td className="p-3"><div className="flex items-center justify-center gap-2"><button type="button" aria-label={`Sửa ${item.name}`} title="Sửa" className="inline-flex h-9 w-9 items-center justify-center rounded text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50" disabled={busy || (!isCategory && item.status !== "Active")} onClick={() => { setEditing(item); setName(item.name); setFamily(item.family ?? "Motorcycle"); setLogoUrl(item.logoUrl ?? ""); setLogoFile(null); }}><EditIcon /></button><button type="button" aria-label={`Xóa ${item.name}`} title="Xóa" className="inline-flex h-9 w-9 items-center justify-center rounded text-red-500 hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50" disabled={busy} onClick={() => void remove(item)}><svg aria-hidden="true" viewBox="0 0 448 512" width="14" height="14" fill="currentColor"><path d="M135.2 17.7 128 32H32C14.3 32 0 46.3 0 64s14.3 32 32 32h384c17.7 0 32-14.3 32-32s-14.3-32-32-32h-96l-7.2-14.3C307.4 6.8 296.3 0 284.2 0H163.8c-12.1 0-23.2 6.8-28.6 17.7zM32 128l21.2 339c1.6 25.3 22.6 45 47.9 45h245.8c25.3 0 46.3-19.7 47.9-45L416 128H32zm128 80v224c0 8.8-7.2 16-16 16s-16-7.2-16-16V208c0-8.8 7.2-16 16-16s16 7.2 16 16zm64-16c8.8 0 16 7.2 16 16v224c0 8.8-7.2 16-16 16s-16-7.2-16-16V208c0-8.8 7.2-16 16-16zm96 16v224c0 8.8-7.2 16-16 16s-16-7.2-16-16V208c0-8.8 7.2-16 16-16s16 7.2 16 16z" /></svg></button></div></td></tr>)}</tbody></table></div>{listing.items.length === 0 && <p>Chưa có dữ liệu.</p>}<Pagination page={page} pageSize={pageSize} hasNext={listing.hasNext} onPageChange={setPage} onPageSizeChange={size => { setPageSize(size); setPage(1); }} disabled={busy} /></>}</CardContent></Card></div>;
}
