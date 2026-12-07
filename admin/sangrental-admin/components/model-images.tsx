"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/services/api-client";
import { NotificationService } from "@/services/notification-service";
import Link from "next/link";

type ImageItem = { id: string; mediaType: string; width: number; height: number; isVisible: boolean; isPrimary: boolean; isRetired: boolean; rowVersion: string };
export function ModelImages({ modelId }: { modelId: string }) {
  const endpoint = `/api/admin/catalog/models/${modelId}/images`;
  const [page, setPage] = useState(1);
  const [images, setImages] = useState<ImageItem[] | null>(null);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => { setImages(await apiRequest<ImageItem[]>(`${endpoint}?page=${page}`)); setError(false); }, [endpoint, page]);
  useEffect(() => {
    let active = true;
    apiRequest<ImageItem[]>(`${endpoint}?page=${page}`).then(data => { if (active) setImages(data); }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [endpoint, page]);
  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = event.currentTarget; const file = new FormData(form).get("file");
    if (!(file instanceof File) || !file.size) return;
    const body = new FormData(); body.set("file", file); setBusy(true);
    try { await apiRequest(endpoint, { method: "POST", body }); form.reset(); await load(); await NotificationService.success("Đã tải ảnh."); }
    catch { await NotificationService.error("Không thể tải ảnh. Hãy kiểm tra định dạng, kích thước và kết nối."); }
    finally { setBusy(false); }
  }
  async function change(image: ImageItem, action: string) {
    if (!await NotificationService.confirm("Xác nhận thay đổi ảnh này?")) return;
    setBusy(true);
    try { await apiRequest(`${endpoint}/${image.id}/${action}`, { method: "POST", headers: { "If-Match": `"${image.rowVersion}"` } }); await load(); }
    catch { await NotificationService.error("Không thể cập nhật ảnh. Hãy tải lại và thử lại."); }
    finally { setBusy(false); }
  }
  return <div className="space-y-5"><PageHeader title="Ảnh mẫu xe" actions={<Link href={`/catalog/models/${modelId}/publication`} className="text-primary underline">Kiểm duyệt và công bố</Link>} /><Card><CardContent><form className="flex flex-wrap items-end gap-3" onSubmit={upload}><label className="text-sm">Chọn ảnh<input className="block" type="file" name="file" accept="image/jpeg,image/png,image/webp,image/gif,image/bmp" required /></label><Button type="submit" disabled={busy}>Tải ảnh</Button></form></CardContent></Card><Card><CardContent>
    {error && <p role="alert">Không thể tải danh sách ảnh.</p>}{!images && !error && <p>Đang tải...</p>}
    {images?.map(image => <section key={image.id} className="border-b border-border py-4"><h2 className="font-semibold">Ảnh {image.isPrimary && "· Ảnh chính"}</h2>{/* Authenticated image endpoint must be requested by the browser with the same-origin cookie. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`${endpoint}/${image.id}/content`} alt="Ảnh mẫu xe" width={320} loading="lazy" className="my-2 rounded-lg" /><p className="text-sm">{image.width} × {image.height} · {image.mediaType} · {image.isVisible ? "Hiển thị" : "Ẩn"} {image.isRetired && "· Ngừng sử dụng"}</p>
      {!image.isRetired && <div className="mt-2 flex flex-wrap gap-2">{!image.isVisible && <Button variant="outline" disabled={busy} onClick={() => void change(image, "show")}>Hiển thị</Button>}{image.isVisible && !image.isPrimary && <Button variant="outline" disabled={busy} onClick={() => void change(image, "primary")}>Chọn làm ảnh chính</Button>}{image.isVisible && <Button variant="outline" disabled={busy} onClick={() => void change(image, "hide")}>Ẩn ảnh</Button>}<Button variant="outline" disabled={busy} onClick={() => void change(image, "retire")}>Ngừng sử dụng</Button></div>}</section>)}
    {images?.length === 0 && <p>Chưa có ảnh trên trang này.</p>}<div className="mt-4 flex items-center gap-3"><Button variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Trước</Button><span>Trang {page}</span><Button variant="outline" disabled={!images || images.length < 50} onClick={() => setPage(page + 1)}>Tiếp</Button></div>
  </CardContent></Card></div>;
}
