"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/services/api-client";
import { NotificationService } from "@/services/notification-service";
import { RichTextEditor } from "@/components/rich-text-editor";

type Details = { id: string; name: string; summary?: string | null; description?: string | null; isFeatured?: boolean; rowVersion: string };
export function PublicationForm({ kind, id }: { kind: "models" | "categories"; id: string }) {
  const router = useRouter();
  const [details, setDetails] = useState<Details | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploadPending, setUploadPending] = useState(false);
  const submitting = useRef(false);
  useEffect(() => { let active = true; apiRequest<Details>(`/api/admin/catalog/management/${kind}/${id}/publication`).then(x => { if (active) setDetails(x); }).catch(() => { if (active) setError("Không thể tải dữ liệu kiểm duyệt."); }); return () => { active = false; }; }, [kind, id]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!details || submitting.current || uploadPending) return;
    const values = new FormData(event.currentTarget);
    const value = (key: string) => String(values.get(key) ?? "").trim();
    if (value("description").length > (kind === "models" ? 9992 : 1992)) { setError("Mô tả vượt quá giới hạn cho phép."); return; }
    submitting.current = true; setBusy(true); setError("");
    const body = kind === "models" ? { reason: value("reason"), displayNameVi: value("name"), summaryVi: value("summary"), descriptionVi: value("description"), confirmApproval: values.has("approved"), showOnHome: values.has("featured") } : { reason: value("reason"), nameVi: value("name"), descriptionVi: value("description"), confirmApproval: values.has("approved") };
    try {
      await apiRequest(`/api/admin/catalog/${kind}/${id}/publication`, { method: "POST", headers: { "Content-Type": "application/json", "If-Match": `"${details.rowVersion}"` }, body: JSON.stringify(body) });
      await NotificationService.success("Đã công bố."); router.push(kind === "models" ? "/catalog/models" : "/catalog/categories");
    } catch { setError("Chưa thể công bố. Kiểm tra điều kiện danh mục, ảnh và nội dung; nếu dữ liệu đã thay đổi, tải lại trang."); }
    finally { submitting.current = false; setBusy(false); }
  }
  return <div className="space-y-5"><PageHeader title={kind === "models" ? "Kiểm duyệt mẫu xe" : "Kiểm duyệt loại xe"} /><Card><CardContent>
    {error && <p role="alert" className="text-destructive">{error}</p>}{!details && !error && <p>Đang tải...</p>}
    {details && <form className="space-y-4" onSubmit={submit}><Input label="Tên hiển thị tiếng Việt" name="name" required maxLength={kind === "models" ? 200 : 160} defaultValue={details.name} />
      {kind === "models" && <Input label="Tóm tắt" name="summary" maxLength={1000} defaultValue={details.summary ?? ""} />}
      <RichTextEditor name="description" initialValue={details.description ?? ""} owner={{ kind: kind === "models" ? "model" : "category", id }} onPendingChange={setUploadPending} />
      <Input label="Lý do kiểm duyệt" name="reason" required maxLength={1000} />
      {kind === "models" && <label className="flex gap-2 text-sm"><input name="featured" type="checkbox" defaultChecked={details.isFeatured} />Hiển thị trên trang chủ</label>}
      <label className="flex gap-2 text-sm"><input name="approved" type="checkbox" required />Tôi xác nhận đã kiểm duyệt nội dung và ảnh.</label>
      {uploadPending && <p role="status">Đang tải nội dung; vui lòng chờ trước khi công bố.</p>}
      <Button type="submit" isLoading={busy} disabled={uploadPending}>Duyệt và công bố</Button></form>}
  </CardContent></Card></div>;
}
