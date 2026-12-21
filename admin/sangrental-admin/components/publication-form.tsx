"use client";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/services/api-client";
import { NotificationService } from "@/services/notification-service";
import { RichTextEditor } from "@/components/rich-text-editor";
import { failureReason } from "@/components/model-create";

type Details = { id: string; name: string; summary?: string | null; description?: string | null; categoryName?: string | null; brandName?: string | null; isFeatured?: boolean; rowVersion: string };
export function PublicationForm({ kind, id, embedded = false, pricing, images }: { kind: "models" | "categories"; id: string; embedded?: boolean; pricing?: ReactNode; images?: ReactNode }) {
  const router = useRouter();
  const [details, setDetails] = useState<Details | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploadPending, setUploadPending] = useState(false);
  const submitting = useRef(false);
  const formId = `publication-${kind}-${id}`;
  useEffect(() => { let active = true; apiRequest<Details>(`/api/admin/catalog/management/${kind}/${id}/publication`).then(x => { if (active) setDetails(x); }).catch(() => { if (active) setError("Không thể tải dữ liệu kiểm duyệt."); }); return () => { active = false; }; }, [kind, id]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!details || submitting.current || uploadPending) return;
    const values = new FormData(event.currentTarget);
    const value = (key: string) => String(values.get(key) ?? "").trim();
    if (value("description").length > (kind === "models" ? 9992 : 1992)) { setError("Mô tả vượt quá giới hạn cho phép."); return; }
    submitting.current = true; setBusy(true); setError("");
    const body = kind === "models" ? { displayNameVi: value("name"), summaryVi: value("summary"), descriptionVi: value("description"), confirmApproval: values.has("approved"), showOnHome: values.has("featured") } : { reason: value("reason"), nameVi: value("name"), descriptionVi: value("description"), confirmApproval: values.has("approved") };
    try {
      await apiRequest(`/api/admin/catalog/${kind}/${id}/publication`, { method: "POST", headers: { "Content-Type": "application/json", "If-Match": `"${details.rowVersion}"` }, body: JSON.stringify(body) });
      await NotificationService.success("Đã công bố."); router.push(kind === "models" ? "/catalog/models" : "/catalog/categories");
    } catch (cause) { setError(`Chưa thể công bố. ${failureReason(cause)}`); }
    finally { submitting.current = false; setBusy(false); }
  }
  const content = <>
    {error && <p role="alert" className="order-first text-destructive">{error}</p>}{!details && !error && <p>Đang tải...</p>}
    {details && <><form id={formId} onSubmit={submit} /><div className="space-y-4"><Input form={formId} label={embedded ? "Tên mẫu xe" : "Tên hiển thị tiếng Việt"} name="name" required maxLength={kind === "models" ? 200 : 160} defaultValue={details.name} />
      {embedded && <><Input label="Loại xe" value={details.categoryName ?? "Không có dữ liệu"} readOnly hint="Không thể thay đổi tại đây." /><Input label="Hãng xe" value={details.brandName ?? "Không có dữ liệu"} readOnly hint="Không thể thay đổi tại đây." /></>}</div>
      {pricing}<div className="space-y-4">
      {kind === "models" && <Input form={formId} label="Tóm tắt" name="summary" maxLength={1000} defaultValue={details.summary ?? ""} />}
      <RichTextEditor form={formId} name="description" initialValue={details.description ?? ""} owner={{ kind: kind === "models" ? "model" : "category", id }} onPendingChange={setUploadPending} />
      </div>{images}<div className="space-y-4">
      {kind === "categories" && <Input form={formId} label="Lý do kiểm duyệt" name="reason" required maxLength={1000} />}
      {kind === "models" && <label className="flex gap-2 text-sm"><input form={formId} name="featured" type="checkbox" defaultChecked={details.isFeatured} />Hiển thị trên trang chủ</label>}
      <label className="flex gap-2 text-sm"><input form={formId} name="approved" type="checkbox" required />Tôi xác nhận đã kiểm duyệt nội dung và ảnh.</label>
      {uploadPending && <p role="status">Đang tải nội dung; vui lòng chờ trước khi công bố.</p>}
      <Button form={formId} type="submit" isLoading={busy} disabled={uploadPending}>Duyệt và công bố</Button></div></>}
  </>;
  return embedded ? <div className="space-y-4">{content}</div> : <div className="space-y-5"><PageHeader title={kind === "models" ? "Kiểm duyệt mẫu xe" : "Kiểm duyệt loại xe"} /><Card><CardContent><div className="space-y-4">{content}</div></CardContent></Card></div>;
}
