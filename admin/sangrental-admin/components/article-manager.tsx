"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Pagination } from "@/components/ui/pagination";
import { RichTextEditor } from "@/components/rich-text-editor";
import { EditIcon } from "@/components/ui/edit-icon";
import { Checkbox } from "@/components/ui/checkbox";
import { apiRequest, ApiError } from "@/services/api-client";
import { NotificationService } from "@/services/notification-service";

type Article = { id: string; title: string; topic?: string | null; rowVersion: string; createdAtUtc: string; isPublished: boolean; coverMediaId?: string | null };
type Draft = { id: string; title: string; content: string; topic?: string; summary?: string; seoTitle?: string; seoDescription?: string; coverMediaId?: string | null; isPublished?: boolean };
type ArticleDetails = Draft & { rowVersion: string; isPublished: boolean; slug: string };
const pendingKey = "sangrental.article.pending";
const mediaUrl = (id: string) => `/media/content/${id.replaceAll("-", "")}`;
const mediaGuid = (id: string) => id.replace(/^([a-f0-9]{8})([a-f0-9]{4})([a-f0-9]{4})([a-f0-9]{4})([a-f0-9]{12})$/i, "$1-$2-$3-$4-$5");

function articleSlug(value: string) {
  return value.toLowerCase().replace(/đ/g, "d").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function ArticleManager() {
  const [items, setItems] = useState<Article[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState<Draft | null>(null);
  const [detailsAvailable, setDetailsAvailable] = useState<boolean | null>(null);
  const [managementAvailable, setManagementAvailable] = useState(false);
  const [coverAvailable, setCoverAvailable] = useState(false);
  const [deleteAvailable, setDeleteAvailable] = useState(false);
  const [bulkDeleteAvailable, setBulkDeleteAvailable] = useState(false);
  const [publicationOnSaveAvailable, setPublicationOnSaveAvailable] = useState(false);
  const [isPublished, setIsPublished] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [coverMediaId, setCoverMediaId] = useState<string | null>(null);
  const [coverUploading, setCoverUploading] = useState(false);
  const coverLock = useRef(false);
  const coverInput = useRef<HTMLInputElement>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [title, setTitle] = useState("");
  const [mediaPending, setMediaPending] = useState(false);
  const [draftId, setDraftId] = useState("");
  const [editing, setEditing] = useState<ArticleDetails | null>(null);
  const lock = useRef(false);
  const drag = useRef<{ id: string; x: number; y: number } | null>(null);
  const [dragged, setDragged] = useState<string | null>(null);
  const [target, setTarget] = useState<string | null>(null);
  const load = useCallback(async () => { const rows = await apiRequest<Article[]>("/api/admin/articles/"); setItems(rows); setSelected(current => current.filter(id => rows.some(row => row.id === id))); setError(""); }, []);
  useEffect(() => {
    let active = true;
    apiRequest<{ articleDetails: boolean; articleManagement?: boolean; articleCover?: boolean; articleDelete?: boolean; articleBulkDelete?: boolean; articlePublicationOnSave?: boolean }>("/api/admin/articles/capabilities").then(result => { if (active) { setDetailsAvailable(result.articleDetails); setManagementAvailable(result.articleManagement === true); setCoverAvailable(result.articleCover === true); setDeleteAvailable(result.articleDelete === true); setBulkDeleteAvailable(result.articleBulkDelete === true); setPublicationOnSaveAvailable(result.articlePublicationOnSave === true); } }).catch(failure => {
      if (!active) return;
      if (failure instanceof ApiError && failure.status === 404) setDetailsAvailable(false);
      else setError("Không thể kiểm tra phiên bản API bài viết. Vui lòng tải lại trang.");
    });
    apiRequest<Article[]>("/api/admin/articles/").then(data => { if (active) setItems(data); }).catch(() => { if (active) setError("Không thể tải danh sách bài viết."); });
    Promise.resolve().then(() => {
      try {
        const saved = sessionStorage.getItem(pendingKey);
        if (active && saved) setPending(JSON.parse(saved) as Draft);
      } catch { if (active) setError("Không thể khôi phục bài viết đang chờ lưu."); }
    });
    return () => { active = false; };
  }, []);

  async function send(draft: Draft) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError("");
    try {
      sessionStorage.setItem(pendingKey, JSON.stringify(draft)); setPending(draft);
      await apiRequest("/api/admin/articles/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...draft, ...(draft.coverMediaId ? { coverMediaId: mediaGuid(draft.coverMediaId) } : {}) }) });
      sessionStorage.removeItem(pendingKey); setPending(null); setOpen(false);
      try { await load(); } catch { setError("Đã lưu bài viết nhưng chưa tải lại được danh sách."); return; }
      await NotificationService.success("Đã thêm bài viết.");
    } catch (failure) {
      const code = failure instanceof ApiError && typeof failure.body === "object" && failure.body !== null && "code" in failure.body ? String(failure.body.code) : "";
      if (failure instanceof ApiError && ([400, 401, 403, 413].includes(failure.status) || code === "article.slug_duplicate")) {
        sessionStorage.removeItem(pendingKey); setPending(null);
        setError(code === "article.slug_duplicate" ? "Liên kết tĩnh đã tồn tại. Hãy chọn tiêu đề khác." : failure.status === 401 || failure.status === 403 ? "Phiên đăng nhập hoặc quyền truy cập không hợp lệ. Hãy tải lại trang." : "Tiêu đề hoặc nội dung không hợp lệ. Vui lòng kiểm tra lại.");
      } else setError("Chưa xác nhận được kết quả lưu. Hãy thử lại cùng nội dung để tránh tạo trùng.");
    } finally { lock.current = false; setBusy(false); }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (name: string) => String(form.get(name) ?? "").trim();
    if (detailsAvailable && !articleSlug(value("title"))) { setError("Tiêu đề cần chứa chữ hoặc số để tạo liên kết tĩnh."); return; }
    if (!value("content")) { setError("Vui lòng nhập nội dung chi tiết."); return; }
    if (mediaPending || coverLock.current) { setError("Vui lòng chờ tải media hoàn tất."); return; }
    const basic = { id: draftId, title: value("title"), content: value("content"), ...(coverAvailable ? { coverMediaId } : {}), ...(publicationOnSaveAvailable ? { isPublished } : {}) };
    if (editing) { void saveEdit({ ...basic, topic: value("topic"), summary: value("summary"), seoTitle: value("seoTitle"), seoDescription: value("seoDescription") }); return; }
    void send(detailsAvailable ? { ...basic, topic: value("topic"), summary: value("summary"), seoTitle: value("seoTitle"), seoDescription: value("seoDescription") } : basic);
  }
  async function edit(item: Article) {
    if (lock.current) return; lock.current = true; setBusy(true); setError("");
    try { const detail = await apiRequest<ArticleDetails>(`/api/admin/articles/${item.id}`); setEditing(detail); setDraftId(detail.id); setTitle(detail.title); setCoverMediaId(detail.coverMediaId ?? null); setIsPublished(detail.isPublished); setOpen(true); }
    catch { setError("Không thể tải bài viết để chỉnh sửa."); }
    finally { lock.current = false; setBusy(false); }
  }
  async function saveEdit(draft: Draft) {
    if (!editing || lock.current) return; lock.current = true; setBusy(true); setError("");
    try {
      await apiRequest(`/api/admin/articles/${draft.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...draft, version: editing.rowVersion, coverMediaSpecified: coverAvailable }) });
      setOpen(false); setEditing(null); await load(); await NotificationService.success("Đã lưu bài viết.");
    } catch (failure) {
      const code = failure instanceof ApiError && typeof failure.body === "object" && failure.body !== null && "code" in failure.body ? String(failure.body.code) : "";
      setError(code === "article.slug_duplicate" ? "Liên kết tĩnh đã tồn tại. Hãy chọn tiêu đề khác." : failure instanceof ApiError && failure.status === 409 ? "Bài viết đã thay đổi. Hãy sao chép nội dung, mở lại bài và thử lại." : "Chưa thể xác nhận kết quả lưu. Hãy sao chép nội dung và mở lại bài viết để kiểm tra.");
    }
    finally { lock.current = false; setBusy(false); }
  }
  async function uploadCover(file: File) {
    if (coverLock.current || !draftId) return;
    coverLock.current = true; setCoverUploading(true); setError("");
    try {
      const body = new FormData(); body.set("upload", file);
      const result = await apiRequest<{ url: string }>(`/api/admin/content-media/article/${draftId}`, { method: "POST", body });
      const match = /^\/media\/content\/([a-f0-9]{32})$/.exec(result.url);
      if (!match) throw new Error("Invalid media URL");
      setCoverMediaId(mediaGuid(match[1]));
    } catch { setError("Không thể tải ảnh giới thiệu. Vui lòng kiểm tra tệp và thử lại."); }
    finally { coverLock.current = false; setCoverUploading(false); }
  }
  async function remove(item: Article) {
    if (lock.current || busy || pending) return;
    if (!await NotificationService.confirm(`Xóa vĩnh viễn bài viết “${item.title}”? Không thể khôi phục sau khi xóa.`)) return;
    if (lock.current) return;
    lock.current = true; setBusy(true); setError("");
    try {
      await apiRequest(`/api/admin/articles/${item.id}`, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ version: item.rowVersion }) });
      try { await load(); } catch { setError("Đã xóa bài viết nhưng chưa tải lại được danh sách."); return; }
      await NotificationService.success("Đã xóa bài viết.");
    } catch (failure) {
      await NotificationService.error(failure instanceof ApiError && failure.status === 409 ? "Bài viết đã thay đổi. Hãy tải lại danh sách trước khi xóa." : "Chưa thể xác nhận kết quả xóa. Hãy tải lại danh sách để kiểm tra.");
    } finally { lock.current = false; setBusy(false); }
  }
  async function removeSelected() {
    if (!items || lock.current || busy || pending || selected.length === 0) return;
    const chosen = items.filter(item => selected.includes(item.id));
    if (chosen.length !== selected.length || chosen.length > 100) { setError("Danh sách đã thay đổi. Hãy tải lại và chọn bài viết."); return; }
    if (!await NotificationService.confirm(`Xóa vĩnh viễn ${chosen.length} bài viết đã chọn? Các bài đang công bố sẽ bị gỡ khỏi website và không thể khôi phục.`)) return;
    if (lock.current) return;
    lock.current = true; setBusy(true); setError("");
    try {
      await apiRequest("/api/admin/articles/bulk-delete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: chosen.map(item => ({ id: item.id, version: item.rowVersion })) }) });
      setSelected([]); setPage(1);
      try { await load(); } catch { setError("Đã xóa bài viết nhưng chưa tải lại được danh sách."); return; }
      await NotificationService.success(`Đã xóa ${chosen.length} bài viết.`);
    } catch (failure) {
      await NotificationService.error(failure instanceof ApiError && failure.status === 409 ? "Có bài viết đã thay đổi. Hãy tải lại danh sách và chọn lại." : "Chưa thể xác nhận kết quả xóa. Hãy tải lại danh sách để kiểm tra.");
    } finally { lock.current = false; setBusy(false); }
  }
  async function move(article: Article, position: number) {
    if (!items || lock.current || pending || position < 1 || position > items.length || items[position - 1].id === article.id) return;
    lock.current = true; setBusy(true);
    try {
      await apiRequest("/api/admin/articles/order", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: article.id, position, items: items.map(x => ({ id: x.id, version: x.rowVersion })) }) });
      await load();
    } catch { await NotificationService.error("Chưa thể đổi thứ tự. Hãy tải lại danh sách trước khi thử lại."); }
    finally { lock.current = false; setBusy(false); }
  }
  function rowAt(x: number, y: number) {
    return document.elementFromPoint(x, y)?.closest<HTMLTableRowElement>("tr[data-article-id]")?.dataset.articleId ?? null;
  }
  const pageItems = (items ?? []).slice((page - 1) * pageSize, page * pageSize);
  const selectedOnPage = pageItems.filter(item => selected.includes(item.id)).length;
  function selectPage(checked: boolean) {
    const ids = pageItems.map(item => item.id);
    const next = checked ? [...new Set([...selected, ...ids])] : selected.filter(id => !ids.includes(id));
    if (next.length > 100) { setError("Chỉ có thể xóa tối đa 100 bài viết mỗi lần."); return; }
    setError(""); setSelected(next);
  }
  function selectItem(id: string, checked: boolean) {
    if (checked && selected.length >= 100) { setError("Chỉ có thể xóa tối đa 100 bài viết mỗi lần."); return; }
    setError(""); setSelected(current => checked ? [...current, id] : current.filter(value => value !== id));
  }
  function createdDate(value: string) {
    const date = new Date(/(?:Z|[+-]\d{2}:\d{2})$/i.test(value) ? value : `${value}Z`);
    return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeZone: "Asia/Ho_Chi_Minh" }).format(date);
  }
  if (open) return <div className="space-y-5">
    <PageHeader title={editing ? "Chỉnh sửa bài viết" : "Thêm bài viết"} />
    <Card><CardContent>
      <form onSubmit={submit} className="space-y-4"><h2 id="article-dialog-title" className="text-lg font-semibold">{editing ? "Chỉnh sửa bài viết" : "Thêm bài viết"}</h2>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Input label="Tiêu đề bài viết" name="title" required maxLength={200} value={title} onChange={event => setTitle(event.target.value)} disabled={busy || !!pending} />
        {detailsAvailable ? <><Input label="Liên kết tĩnh" value={editing?.slug || articleSlug(title)} readOnly hint={editing ? "Liên kết được giữ nguyên khi sửa tiêu đề." : "Được tạo tự động từ tiêu đề."} />
        <Input label="Chủ đề" name="topic" defaultValue={editing?.topic ?? ""} maxLength={200} disabled={busy || !!pending} />
        <div className="space-y-2">
          <span className="block text-sm font-medium text-foreground">Ảnh giới thiệu</span>
          <div className="max-w-xl rounded-xl border border-border bg-card p-3 focus-within:ring-2 focus-within:ring-ring/30">
            <input ref={coverInput} id="article-cover" aria-label="Chọn ảnh giới thiệu" aria-describedby="article-cover-hint" type="file" accept="image/jpeg,image/png,image/webp" disabled={!coverAvailable || busy || !!pending || coverUploading} onChange={event => { const file = event.target.files?.[0]; event.target.value = ""; if (file) void uploadCover(file); }} className="sr-only" />
            {coverMediaId ? <div className="flex items-center gap-3">
              <Image src={mediaUrl(coverMediaId)} alt="Ảnh giới thiệu bài viết" width={120} height={80} unoptimized className="h-20 w-28 shrink-0 rounded-lg bg-muted object-cover sm:w-32" />
              <div className="min-w-0"><p id="article-cover-hint" className="text-xs leading-5 text-muted-foreground">Hiển thị cùng bài viết trên trang chủ.</p><div className="mt-2 flex flex-wrap items-center gap-2"><button type="button" disabled={!coverAvailable || busy || !!pending || coverUploading} onClick={() => coverInput.current?.click()} className="inline-flex min-h-9 items-center justify-center rounded-lg border border-border px-3 text-xs font-semibold transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50">Thay ảnh</button><button type="button" disabled={busy || !!pending || coverUploading} onClick={() => setCoverMediaId(null)} className="min-h-9 rounded-lg px-2 text-xs font-semibold text-muted-foreground hover:bg-accent hover:text-destructive focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50">Bỏ ảnh</button></div></div>
            </div> : <label htmlFor="article-cover" aria-disabled={!coverAvailable || busy || !!pending || coverUploading} className={`flex min-h-24 items-center justify-center gap-3 rounded-lg border border-dashed border-input bg-muted/30 px-4 py-3 text-left transition-colors ${!coverAvailable || busy || !!pending || coverUploading ? "cursor-not-allowed opacity-50" : "cursor-pointer hover:border-primary/60 hover:bg-primary/5"}`}>
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary"><svg aria-hidden="true" viewBox="0 0 512 512" className="h-4 w-4" fill="currentColor"><path d="M448 64H64C28.7 64 0 92.7 0 128v256c0 35.3 28.7 64 64 64h384c35.3 0 64-28.7 64-64V128c0-35.3-28.7-64-64-64zM160 144a48 48 0 1 1 0 96 48 48 0 0 1 0-96zm304 240c0 8.8-7.2 16-16 16H64c-8.8 0-16-7.2-16-16v-20.1l96.6-96.6c6.2-6.2 16.4-6.2 22.6 0l40.8 40.8 104.6-104.6c6.2-6.2 16.4-6.2 22.6 0L464 332.1z" /></svg></span>
              <span><span className="block text-sm font-semibold text-foreground">Chọn ảnh giới thiệu</span><span id="article-cover-hint" className="mt-1 block text-xs text-muted-foreground">JPG, PNG hoặc WebP</span></span>
            </label>}
          </div>
          {!coverAvailable && <p className="text-sm text-muted-foreground">Chức năng tải ảnh đang chờ cập nhật API.</p>}
          {coverUploading && <p role="status" className="text-sm text-muted-foreground">Đang tải ảnh...</p>}
        </div>
        <Textarea label="Giới thiệu ngắn gọn" name="summary" defaultValue={editing?.summary ?? ""} maxLength={1000} disabled={busy || !!pending} />
        <RichTextEditor name="content" initialValue={editing?.content ?? ""} label="Nội dung chi tiết" owner={{ kind: "article", id: draftId }} onPendingChange={setMediaPending} />
        <Input label="Title (SEO)" name="seoTitle" defaultValue={editing?.seoTitle ?? ""} maxLength={200} disabled={busy || !!pending} hint="Để trống để dùng tiêu đề bài viết." />
        <Textarea label="Description (SEO)" name="seoDescription" defaultValue={editing?.seoDescription ?? ""} maxLength={300} disabled={busy || !!pending} hint="Để trống để dùng tối đa 155 ký tự đầu của nội dung." />
        </> : <><Textarea label="Nội dung" name="content" required maxLength={50000} rows={12} disabled={busy || !!pending} /><p className="text-sm text-muted-foreground">Bản hiện tại lưu tiêu đề và nội dung. Các trường bổ sung đang được hoàn thiện.</p></>}
        <div className="space-y-1"><Checkbox label="Hiển thị bài viết" checked={isPublished} onChange={event => setIsPublished(event.target.checked)} disabled={busy || !!pending || !publicationOnSaveAvailable} />{!publicationOnSaveAvailable && <p className="text-sm text-muted-foreground">Chức năng hiển thị đang chờ cập nhật API.</p>}</div>
        <div className="flex justify-end gap-2"><Button type="button" variant="outline" disabled={busy || !!pending || mediaPending || coverUploading} onClick={() => setOpen(false)}>Hủy</Button>{pending ? <Button type="button" disabled={busy} onClick={() => void send(pending)}>Thử lưu lại</Button> : <Button type="submit" disabled={mediaPending || coverUploading} isLoading={busy}>Lưu bài viết</Button>}</div>
      </form>
    </CardContent></Card>
  </div>;

  return <div className="space-y-5">
    <PageHeader title="Tin tức, bài viết" actions={<Button disabled={busy || !!pending || detailsAvailable === null || !items} onClick={() => { setError(""); setTitle(""); setCoverMediaId(null); setIsPublished(false); setEditing(null); setDraftId(crypto.randomUUID()); setOpen(true); }}>Thêm bài viết</Button>} />
    <Card><CardContent>
      {error && <p role="alert" className="mb-4 text-sm text-destructive">{error}</p>}
      {detailsAvailable && !managementAvailable && <p className="mb-4 text-sm text-muted-foreground">Chức năng sửa và công bố đang chờ cập nhật API.</p>}
      {pending && <div className="mb-4 flex flex-wrap items-center gap-3 text-sm"><span>Có bài viết chưa xác nhận kết quả lưu: {pending.title}</span><Button disabled={busy || detailsAvailable === null || (!!pending.coverMediaId && !coverAvailable) || (pending.isPublished === true && !publicationOnSaveAvailable) || (!detailsAvailable && ("topic" in pending || "summary" in pending || "seoTitle" in pending || "seoDescription" in pending))} onClick={() => void send(pending)}>Thử lưu lại</Button></div>}
      {!items && !error && <p>Đang tải...</p>}
      {items && <>{selected.length > 0 && <div className="mb-3 flex items-center gap-3"><span className="text-sm">Đã chọn {selected.length} bài viết</span><Button type="button" variant="outline" disabled={busy || !!pending || !bulkDeleteAvailable} onClick={() => void removeSelected()}>Xóa đã chọn</Button></div>}<div className="overflow-x-auto rounded-xl border border-border"><table className="admin-data-table data-table w-full min-w-[1000px] text-left text-sm"><thead><tr className="border-b border-border"><th scope="col" className="p-3"><input type="checkbox" className="h-4 w-4 cursor-pointer rounded border-input accent-primary disabled:cursor-not-allowed disabled:opacity-50" aria-label="Chọn tất cả bài viết trên trang này" checked={pageItems.length > 0 && selectedOnPage === pageItems.length} ref={node => { if (node) node.indeterminate = selectedOnPage > 0 && selectedOnPage < pageItems.length; }} onChange={event => selectPage(event.target.checked)} disabled={busy || !!pending || !bulkDeleteAvailable || pageItems.length === 0} /></th><th scope="col" className="p-3">Ảnh bìa</th><th scope="col" className="p-3">Tiêu đề bài viết</th><th scope="col" className="p-3">Chuyên mục</th><th scope="col" className="p-3">Tác giả &amp; Ngày tạo</th><th scope="col" className="p-3">Nổi bật</th><th scope="col" className="p-3">Thứ tự / Kéo thả</th><th scope="col" className="p-3">Trạng thái</th><th scope="col" className="p-3 text-center">Thao tác</th></tr></thead><tbody>
        {pageItems.map((item, pageIndex) => { const index = (page - 1) * pageSize + pageIndex; return <tr key={item.id} data-article-id={item.id} className={`border-b border-border ${dragged === item.id ? "opacity-50" : ""} ${target === item.id && dragged !== item.id ? "bg-primary/10" : ""}`}>
          <td className="p-3"><Checkbox aria-label={`Chọn ${item.title}`} checked={selected.includes(item.id)} onChange={event => selectItem(item.id, event.target.checked)} disabled={busy || !!pending || !bulkDeleteAvailable} /></td><td className="p-3">{item.coverMediaId ? <Image src={mediaUrl(item.coverMediaId)} alt="" width={48} height={48} unoptimized className="h-12 w-12 rounded-md object-cover" /> : <span className="flex h-12 w-12 items-center justify-center rounded-md bg-muted text-center text-xs text-muted-foreground">—</span>}</td>
          <td className="max-w-xs p-3 font-semibold">{item.title}</td>
          <td className="p-3 text-muted-foreground">{item.topic || "—"}</td>
          <td className="p-3"><span className="text-muted-foreground">—</span><div className="mt-1 text-xs text-muted-foreground">{createdDate(item.createdAtUtc)}</div></td>
          <td className="p-3 text-muted-foreground">—</td>
          <td className="p-3"><div className="flex items-center gap-2"><button type="button" disabled={busy || !!pending || items.length < 2} aria-label={`Di chuyển ${item.title}, vị trí ${index + 1}. Dùng phím mũi tên lên hoặc xuống`} title="Kéo để đổi thứ tự; dùng phím mũi tên lên hoặc xuống" className="touch-none cursor-grab rounded p-2 text-muted-foreground hover:bg-muted active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50"
            onPointerDown={event => { if (event.button !== 0) return; drag.current = { id: item.id, x: event.clientX, y: event.clientY }; event.currentTarget.setPointerCapture(event.pointerId); }}
            onPointerMove={event => { const current = drag.current; if (current?.id === item.id && Math.hypot(event.clientX - current.x, event.clientY - current.y) >= 5) { setDragged(item.id); setTarget(rowAt(event.clientX, event.clientY)); } }}
            onPointerUp={event => { const current = drag.current; const destination = rowAt(event.clientX, event.clientY); drag.current = null; setDragged(null); setTarget(null); if (!current || Math.hypot(event.clientX - current.x, event.clientY - current.y) < 5 || !destination || destination === current.id) return; void move(item, items.findIndex(x => x.id === destination) + 1); }}
            onPointerCancel={() => { drag.current = null; setDragged(null); setTarget(null); }}
            onKeyDown={event => { if (event.key === "ArrowUp" || event.key === "ArrowDown") { event.preventDefault(); void move(item, index + (event.key === "ArrowUp" ? 0 : 2)); } }}><span aria-hidden="true">⠿</span></button><span>{index + 1}</span></div></td>
          <td className="p-3"><span className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${item.isPublished ? "bg-success/10 text-success" : "bg-muted text-muted-foreground"}`}>{item.isPublished ? "Đã công bố" : "Bản nháp"}</span></td>
          <td className="p-3"><div className="flex items-center justify-center gap-2"><button type="button" aria-label={`Sửa ${item.title}`} title="Sửa" className="inline-flex h-9 w-9 items-center justify-center rounded hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50" disabled={busy || !!pending || !managementAvailable} onClick={() => void edit(item)}><EditIcon /></button><button type="button" aria-label={`Xóa ${item.title}`} title={deleteAvailable ? "Xóa" : "Chờ cập nhật API"} className="inline-flex h-9 w-9 items-center justify-center rounded text-red-500 hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50" disabled={busy || !!pending || !deleteAvailable} onClick={() => void remove(item)}><svg aria-hidden="true" viewBox="0 0 448 512" width="14" height="14" fill="currentColor"><path d="M135.2 17.7 128 32H32C14.3 32 0 46.3 0 64s14.3 32 32 32h384c17.7 0 32-14.3 32-32s-14.3-32-32-32h-96l-7.2-14.3C307.4 6.8 296.3 0 284.2 0H163.8c-12.1 0-23.2 6.8-28.6 17.7zM32 128l21.2 339c1.6 25.3 22.6 45 45 45h245.8c25.3 0 46.3-19.7 47.9-45L416 128H32z" /></svg></button></div></td>
        </tr>; })}
      </tbody></table>{items.length === 0 && <p className="py-6 text-center text-muted-foreground">Chưa có bài viết.</p>}</div>
      <Pagination page={page} pageSize={pageSize} hasNext={page * pageSize < items.length} onPageChange={setPage} onPageSizeChange={size => { setPageSize(size); setPage(1); }} disabled={busy} /></>}
    </CardContent></Card>

  </div>;
}
