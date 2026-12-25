"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import { PageHeader } from "@/components/layout/page-header";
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
  const [busy, setBusy] = useState(false);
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
          setAvatar(null); if (avatarInput.current) avatarInput.current.value = "";
          try { await load(); } catch { setItems(null); }
          setError("Đánh giá đã được lưu và công bố, nhưng chưa xác minh được ảnh đại diện. Hãy kiểm tra danh sách và tải ảnh lại nếu cần."); return;
        }
      }
      setAvatar(null); if (avatarInput.current) avatarInput.current.value = "";
      await load();
      await NotificationService.success("Đã lưu và công bố đánh giá.");
    } catch { setError(createdReview ? "Đánh giá đã được lưu và công bố, nhưng chưa tải lại được danh sách. Hãy tải lại để kiểm tra." : "Chưa xác minh được kết quả lưu. Hãy tải lại danh sách trước khi thử lại để tránh tạo trùng."); }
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
  return <div className="space-y-6"><PageHeader title="Đánh giá khách hàng" description="Trang chủ hiển thị tối đa 5 đánh giá đã công bố mới nhất." />
    {error && <div role="alert" className="flex gap-3 text-sm text-destructive"><span>{error}</span><button type="button" onClick={() => void load().then(() => setError("")).catch(() => setError("Không tải được danh sách đánh giá."))} className="underline">Tải lại danh sách</button></div>}
    <form onSubmit={event => void create(event)} className="space-y-4 rounded-xl border border-border bg-card p-5"><h2 className="text-lg font-semibold">Thêm đánh giá</h2><div className="grid gap-4 sm:grid-cols-2"><label className="space-y-1 text-sm"><span>Tên hiển thị của khách hàng</span><input className={inputClass} value={name} onChange={e => setName(e.target.value)} maxLength={120} required /></label><label className="space-y-1 text-sm"><span>Điểm đánh giá</span><select className={inputClass} value={rating} onChange={e => setRating(Number(e.target.value))}>{[5,4,3,2,1].map(value => <option key={value} value={value}>{value} sao</option>)}</select></label></div><label className="block space-y-1 text-sm"><span>Nội dung đánh giá</span><textarea className={inputClass} value={content} onChange={e => setContent(e.target.value)} maxLength={2000} rows={4} required /></label><label className="block space-y-1 text-sm"><span>Ảnh đại diện (không bắt buộc)</span><input ref={avatarInput} type="file" accept="image/jpeg,image/png,image/webp" onChange={e => setAvatar(e.target.files?.[0] ?? null)} className={inputClass} /></label><button type="submit" disabled={busy} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Lưu đánh giá</button></form>
    <section className="space-y-3"><h2 className="text-lg font-semibold">Danh sách đánh giá</h2>{items === null ? <p className="text-sm text-muted-foreground">{error ? "Chưa tải được danh sách." : "Đang tải..."}</p> : items.length === 0 ? <p className="text-sm text-muted-foreground">Chưa có đánh giá nào.</p> : items.map(item => <article key={item.id} className="space-y-2 rounded-xl border border-border bg-card p-4"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">{item.customerName} · {item.rating}/5</h3><span className="text-xs text-muted-foreground">{item.isPublished ? "Đã công bố" : "Đã ẩn"}</span></div><div className="flex items-center gap-3">{item.hasAvatar && <Image unoptimized src={`/api/customer-reviews/${item.id}/avatar?v=${encodeURIComponent(item.version)}`} alt="" width={48} height={48} className="h-12 w-12 rounded-full object-cover" />}<label className="text-sm underline cursor-pointer">{item.hasAvatar ? "Đổi ảnh đại diện" : "Thêm ảnh đại diện"}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} className="sr-only" onChange={e => { const file = e.target.files?.[0]; e.target.value = ""; if (file) void uploadAvatar(item, file); }} /></label></div><p className="whitespace-pre-wrap text-sm">{item.content}</p><button type="button" disabled={busy} onClick={() => void setPublished(item)} className="rounded-lg border border-border px-3 py-2 text-sm font-semibold disabled:opacity-50">{item.isPublished ? "Ẩn khỏi trang chủ" : "Công bố"}</button></article>)}</section></div>;
}
