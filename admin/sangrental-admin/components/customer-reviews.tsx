"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowsRotate, faPlus, faTrash } from "@fortawesome/free-solid-svg-icons";
import { PageHeader } from "@/components/layout/page-header";
import { EditIcon } from "@/components/ui/edit-icon";
import { ApiError, apiRequest } from "@/services/api-client";
import { NotificationService } from "@/services/notification-service";

type Review = { id: string; customerName: string; content: string; rating: number; isPublished: boolean; hasAvatar: boolean; version: string };
const inputClass = "w-full rounded-lg border border-border bg-white px-3 py-2 text-sm";

export function CustomerReviews() {
  const [items, setItems] = useState<Review[] | null>(null);
  const [name, setName] = useState("");
  const [content, setContent] = useState("");
  const [rating, setRating] = useState(5);
  const [avatar, setAvatar] = useState<File | null>(null);
  const avatarInput = useRef<HTMLInputElement>(null);
  const avatarUrl = useRef<string | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  useEffect(() => () => { if (avatarUrl.current) URL.revokeObjectURL(avatarUrl.current); }, []);
  function updateAvatar(file: File | null) {
    if (avatarUrl.current) URL.revokeObjectURL(avatarUrl.current);
    avatarUrl.current = file ? URL.createObjectURL(file) : null;
    setAvatar(file);
    setAvatarPreview(avatarUrl.current);
    if (!file && avatarInput.current) avatarInput.current.value = "";
  }
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<Review | null>(null);
  const [editContent, setEditContent] = useState("");
  const [editError, setEditError] = useState("");
  const lock = useRef(false);
  const [error, setError] = useState("");
  const load = useCallback(async () => { const result = await apiRequest<Review[]>("/api/admin/customer-reviews"); setItems(result); }, []);
  useEffect(() => { let active = true; apiRequest<Review[]>("/api/admin/customer-reviews").then(result => { if (active) setItems(result); }).catch(() => { if (active) setError("Không tải được đánh giá. Vui lòng kiểm tra kết nối và thử lại."); }); return () => { active = false; }; }, []);
  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current) return;
    lock.current = true; setBusy(true); setError("");
    let createdReview = false;
    try {
      const created = await apiRequest<{ id: string }>("/api/admin/customer-reviews", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ customerName: name, content, rating }) });
      createdReview = true;
      setName(""); setContent(""); setRating(5);
      if (avatar) {
        try {
          const current = (await apiRequest<Review[]>("/api/admin/customer-reviews")).find(item => item.id === created.id);
          if (!current) throw new Error("Review not found");
          const body = new FormData(); body.set("image", avatar); body.set("version", current.version);
          await apiRequest(`/api/admin/customer-reviews/${created.id}/avatar`, { method: "POST", body });
        } catch {
          updateAvatar(null);
          try { await load(); } catch { setItems(null); }
          setError("Đánh giá đã được lưu và công bố, nhưng chưa xác minh được ảnh đại diện. Hãy kiểm tra danh sách và tải ảnh lại nếu cần."); return;
        }
      }
      updateAvatar(null);
      await load();
      await NotificationService.success("Đã lưu và công bố đánh giá.");
    } catch (err) {
      if (createdReview) setError("Đánh giá đã được lưu và công bố, nhưng chưa tải lại được danh sách. Hãy tải lại để kiểm tra.");
      else if (err instanceof ApiError && (err.status === 401 || err.status === 403)) setError("Phiên đăng nhập đã hết hạn hoặc bạn không có quyền quản lý đánh giá. Hãy đăng nhập lại hoặc kiểm tra quyền.");
      else if (err instanceof ApiError && err.status === 400) setError("Yêu cầu không hợp lệ hoặc phiên bảo mật đã hết hạn. Kiểm tra tên, nội dung, điểm đánh giá và tải lại trang trước khi thử lại.");
      else if (err instanceof ApiError && err.status === 404) setError("Không tìm thấy API tạo đánh giá. Hãy kiểm tra cấu hình và phiên bản API.");
      else if (err instanceof ApiError) setError(`Chưa xác minh được kết quả lưu (HTTP ${err.status}). Hãy tải lại danh sách trước khi thử lại để tránh tạo trùng.`);
      else setError("Chưa xác minh được kết quả lưu. Hãy tải lại danh sách trước khi thử lại để tránh tạo trùng.");
    }
    finally { lock.current = false; setBusy(false); }
  }
  async function uploadAvatar(item: Review, file: File) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError("");
    try {
      const body = new FormData(); body.set("image", file); body.set("version", item.version);
      await apiRequest(`/api/admin/customer-reviews/${item.id}/avatar`, { method: "POST", body });
      await load();
    } catch (err) {
      try { await load(); } catch { setItems(null); }
      setError(err instanceof ApiError && err.status === 409 ? "Đánh giá đã thay đổi. Hãy kiểm tra lại trước khi tải ảnh." : "Không thể xác minh ảnh đã được lưu. Hãy kiểm tra định dạng, dung lượng và danh sách trước khi thử lại.");
    } finally { lock.current = false; setBusy(false); }
  }
  async function saveContent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing || lock.current) return;
    const trimmed = editContent.trim();
    if (!trimmed) { setEditError("Vui lòng nhập nội dung đánh giá."); return; }
    lock.current = true; setBusy(true); setEditError("");
    try {
      await apiRequest(`/api/admin/customer-reviews/${editing.id}/content`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content: trimmed, version: editing.version }) });
      setEditing(null); setEditContent("");
      try { await load(); } catch { setItems(null); setError("Đã lưu nội dung nhưng chưa tải lại được danh sách. Vui lòng tải lại."); return; }
      await NotificationService.success("Đã cập nhật nội dung đánh giá.");
    } catch (err) {
      setEditError(err instanceof ApiError && err.status === 409 ? "Đánh giá đã thay đổi. Hãy hủy chỉnh sửa, tải lại danh sách và thử lại." : "Chưa xác minh được kết quả lưu. Hãy tải lại danh sách trước khi thử lại.");
    } finally { lock.current = false; setBusy(false); }
  }
  async function setPublished(item: Review) {
    if (busy) return;
    const next = !item.isPublished;
    if (!next && !await NotificationService.confirm("Ẩn đánh giá này khỏi trang chủ?")) return;
    setBusy(true); setError("");
    try {
      await apiRequest(`/api/admin/customer-reviews/${item.id}/publication`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isPublished: next, version: item.version }) });
      await load();
    } catch (err) {
      try { await load(); } catch { setItems(null); }
      setError(err instanceof ApiError && err.status === 409 ? "Đánh giá đã thay đổi. Hãy kiểm tra danh sách rồi thử lại." : "Chưa xác minh được trạng thái công bố. Hãy tải lại danh sách để kiểm tra.");
    } finally { lock.current = false; setBusy(false); }
  }
  async function remove(item: Review) {
    if (lock.current || busy) return;
    lock.current = true;
    try {
      if (!await NotificationService.confirm("Xóa vĩnh viễn đánh giá này? Đánh giá sẽ không còn hiển thị trên trang chủ.")) return;
      setBusy(true); setError("");
      await apiRequest(`/api/admin/customer-reviews/${item.id}`, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ version: item.version }) });
      try { await load(); } catch { setItems(null); setError("Đã xóa đánh giá nhưng chưa tải lại được danh sách. Vui lòng tải lại."); return; }
      await NotificationService.success("Đã xóa đánh giá.");
    } catch (err) {
      setError(err instanceof ApiError && err.status === 409 ? "Đánh giá đã thay đổi. Hãy tải lại danh sách trước khi xóa." : err instanceof ApiError && err.status === 404 ? "Không tìm thấy đánh giá hoặc API chưa được cập nhật. Hãy tải lại danh sách và kiểm tra API." : err instanceof ApiError && (err.status === 401 || err.status === 403) ? "Phiên đăng nhập đã hết hạn hoặc bạn không có quyền xóa đánh giá." : "Chưa xác minh được kết quả xóa. Hãy tải lại danh sách để kiểm tra.");
    } finally { lock.current = false; setBusy(false); }
  }
  return <div className="space-y-6"><PageHeader title="Đánh giá khách hàng" description="Trang chủ hiển thị tối đa 5 đánh giá đã công bố mới nhất." />
    {error && <div role="alert" className="flex gap-3 text-sm text-destructive"><span>{error}</span><button type="button" onClick={() => void load().then(() => setError("")).catch(() => setError("Không tải được danh sách đánh giá."))} aria-label="Tải lại danh sách" title="Tải lại danh sách" className="inline-flex h-9 w-9 shrink-0 items-center justify-center"><FontAwesomeIcon icon={faArrowsRotate} aria-hidden="true" /></button></div>}
    <form onSubmit={event => void create(event)} className="space-y-4 rounded-xl border border-border bg-card p-5"><h2 className="text-lg font-semibold">Thêm đánh giá</h2><div className="grid gap-4 sm:grid-cols-2"><label className="space-y-1 text-sm"><span>Tên hiển thị của khách hàng</span><input className={inputClass} value={name} onChange={e => setName(e.target.value)} maxLength={120} required /></label><label className="space-y-1 text-sm"><span>Điểm đánh giá</span><select className={inputClass} value={rating} onChange={e => setRating(Number(e.target.value))}>{[5,4,3,2,1].map(value => <option key={value} value={value}>{value} sao</option>)}</select></label></div><label className="block space-y-1 text-sm"><span>Nội dung đánh giá</span><textarea className={inputClass} value={content} onChange={e => setContent(e.target.value)} maxLength={2000} rows={4} required /></label><div className="space-y-2 text-sm"><span className="block">Ảnh đại diện (không bắt buộc)</span><div className="group relative h-24 w-24 overflow-hidden rounded-lg border border-dashed border-border bg-muted">{avatarPreview ? <><Image src={avatarPreview} alt="Ảnh đại diện đã chọn" fill unoptimized sizes="96px" className="object-cover" /><button type="button" disabled={busy} onClick={() => updateAvatar(null)} aria-label="Xóa ảnh đại diện đã chọn" className="absolute right-1 top-1 grid h-8 w-8 place-items-center rounded-full bg-black/75 text-white hover:bg-red-700 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100"><FontAwesomeIcon icon={faTrash} aria-hidden="true" /></button></> : <label className="flex h-full w-full cursor-pointer items-center justify-center text-xl text-muted-foreground hover:text-primary focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary"><FontAwesomeIcon icon={faPlus} aria-hidden="true" /><input ref={avatarInput} type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} aria-label="Thêm ảnh đại diện" onChange={e => { const file = e.target.files?.[0]; if (file) updateAvatar(file); }} className="sr-only" /></label>}</div></div><button type="submit" disabled={busy} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Lưu đánh giá</button></form>
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">Danh sách đánh giá</h2>
      {items === null ? <p className="text-sm text-muted-foreground">{error ? "Chưa tải được danh sách." : "Đang tải..."}</p> : items.length === 0 ? <p className="text-sm text-muted-foreground">Chưa có đánh giá nào.</p> :
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="admin-data-table data-table w-full min-w-[850px] text-left text-sm">
            <thead><tr className="border-b border-border"><th scope="col" className="p-3">Ảnh</th><th scope="col" className="p-3">Khách hàng</th><th scope="col" className="p-3">Điểm</th><th scope="col" className="p-3">Nội dung đánh giá</th><th scope="col" className="p-3 text-center">Trạng thái</th><th scope="col" className="p-3 text-center">Thao tác</th></tr></thead>
            <tbody>{items.map(item => <tr key={item.id} className="border-b border-border last:border-0">
              <td className="p-3"><div className="flex items-center gap-2">{item.hasAvatar && <Image unoptimized src={`/api/customer-reviews/${item.id}/avatar?v=${encodeURIComponent(item.version)}`} alt="" width={48} height={48} className="h-12 w-12 shrink-0 rounded-full object-cover" />}<label className="cursor-pointer whitespace-nowrap text-sm underline focus-within:outline-2 focus-within:outline-primary">{item.hasAvatar ? "Đổi ảnh" : "Thêm ảnh"}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy || editing !== null} className="sr-only" onChange={e => { const file = e.target.files?.[0]; e.target.value = ""; if (file) void uploadAvatar(item, file); }} /></label></div></td>
              <td className="p-3 font-medium">{item.customerName}</td><td className="whitespace-nowrap p-3">{item.rating}/5</td>
              <td className="max-w-lg p-3">{editing?.id === item.id ? <form onSubmit={event => void saveContent(event)} className="space-y-2"><label className="block space-y-1"><span>Nội dung đánh giá</span><textarea className={inputClass} value={editContent} onChange={event => { setEditContent(event.target.value); setEditError(""); }} maxLength={2000} rows={4} required /></label>{editError && <p role="alert" className="text-sm text-destructive">{editError}</p>}<div className="flex flex-wrap gap-2"><button type="submit" disabled={busy} className="rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">Lưu nội dung</button><button type="button" disabled={busy} onClick={() => { setEditing(null); setEditError(""); }} className="rounded-lg border border-border px-3 py-2 text-sm disabled:opacity-50">Hủy</button></div></form> : <p tabIndex={0} className="max-h-16 overflow-y-auto whitespace-pre-wrap break-words focus-visible:outline-2 focus-visible:outline-primary">{item.content}</p>}</td>
              <td className="whitespace-nowrap p-3 text-center"><span className={`inline-flex rounded-full px-3 py-2 text-xs font-medium ${item.isPublished ? "bg-emerald-100 text-emerald-800" : "bg-gray-100 text-gray-700"}`}>{item.isPublished ? "Đã công bố" : "Đã ẩn"}</span>{!item.isPublished && <button type="button" disabled={busy || editing !== null} onClick={() => void setPublished(item)} className="ml-2 underline disabled:opacity-50">Công bố</button>}</td>
              <td className="p-3"><div className="flex items-center justify-center gap-2"><button type="button" disabled={busy || editing !== null} onClick={() => { setEditing(item); setEditContent(item.content); setEditError(""); }} aria-label={`Sửa nội dung đánh giá của ${item.customerName}`} title="Sửa nội dung" className="inline-flex h-9 w-9 items-center justify-center rounded hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50"><EditIcon /></button><button type="button" disabled={busy || editing !== null} onClick={() => void remove(item)} aria-label={`Xóa đánh giá của ${item.customerName}`} title="Xóa đánh giá" className="inline-flex h-9 w-9 items-center justify-center rounded text-red-500 hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50"><FontAwesomeIcon icon={faTrash} aria-hidden="true" className="h-3.5 w-3.5" /></button></div></td>
            </tr>)}</tbody>
          </table>
        </div>}
    </section></div>;
}
