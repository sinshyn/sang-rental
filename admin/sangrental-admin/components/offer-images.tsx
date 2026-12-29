"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPlus, faTrashCan } from "@fortawesome/free-solid-svg-icons";
import { PageHeader } from "@/components/layout/page-header";
import { apiRequest, ApiError } from "@/services/api-client";
import { NotificationService } from "@/services/notification-service";

type Settings = { offerOneImageUrl: string; offerTwoImageUrl: string };
type Result = { settings: Settings | null; version: string | null };

export function OfferImages() {
  const [data, setData] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { let active = true; apiRequest<Result>("/api/admin/system-settings").then(result => { if (active) setData(result); }).catch(() => { if (active) setError("Không thể tải ảnh ưu đãi."); }); return () => { active = false; }; }, []);
  async function upload(index: number, file: File) {
    if (!data || busy) return;
    setBusy(true); setError("");
    try {
      const body = new FormData(); body.set("upload", file);
      const uploaded = await apiRequest<{ url: string }>("/api/admin/system-settings/logo", { method: "POST", body });
      await apiRequest("/api/admin/offer-images", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ offerOneImageUrl: index === 0 ? uploaded.url : data.settings?.offerOneImageUrl ?? "", offerTwoImageUrl: index === 1 ? uploaded.url : data.settings?.offerTwoImageUrl ?? "", version: data.version }) });
      setData(await apiRequest<Result>("/api/admin/system-settings"));
      await NotificationService.success("Đã cập nhật ảnh ưu đãi.");
    } catch (failure) { setError(failure instanceof ApiError && failure.status === 409 ? "Cài đặt đã thay đổi. Hãy tải lại trang trước khi thử lại." : failure instanceof ApiError && failure.status === 404 ? "API đang chạy chưa hỗ trợ lưu ảnh ưu đãi. Hãy cập nhật và khởi động lại API." : "Không thể cập nhật ảnh. Hãy tải lại trang và kiểm tra."); }
    finally { setBusy(false); }
  }
  async function remove(index: number) {
    if (!data || busy) return;
    setBusy(true); setError("");
    try {
      if (!await NotificationService.confirm(`Gỡ ảnh ưu đãi ${index + 1} khỏi trang chủ? Nội dung ưu đãi mặc định sẽ hiển thị lại.`)) return;
      await apiRequest("/api/admin/offer-images", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ offerOneImageUrl: index === 0 ? "" : data.settings?.offerOneImageUrl ?? "", offerTwoImageUrl: index === 1 ? "" : data.settings?.offerTwoImageUrl ?? "", version: data.version }) });
      setData(await apiRequest<Result>("/api/admin/system-settings"));
      await NotificationService.success("Đã gỡ ảnh ưu đãi.");
    } catch (failure) { setError(failure instanceof ApiError && failure.status === 409 ? "Cài đặt đã thay đổi. Hãy tải lại trang trước khi thử lại." : "Không thể gỡ ảnh. Hãy tải lại trang và kiểm tra."); }
    finally { setBusy(false); }
  }
  return <div className="space-y-6"><PageHeader title="Ảnh ưu đãi trang chủ" /><p className="text-sm text-muted-foreground">Chọn ảnh cho từng khung ưu đãi trên trang chủ. Ảnh nên có tỷ lệ 3:2.</p>{error && <p role="alert" className="text-sm text-red-600">{error}</p>}{!data && !error && <p>Đang tải...</p>}{data && <div className="grid gap-5 md:grid-cols-2">{[data.settings?.offerOneImageUrl, data.settings?.offerTwoImageUrl].map((url, index) => <section key={index} className="space-y-3 rounded-xl border p-4"><h2 className="font-bold">Ảnh ưu đãi {index + 1}</h2><div className="group relative aspect-[3/2] overflow-hidden rounded-lg bg-muted">{url && <><Image src={url} alt={`Ảnh ưu đãi ${index + 1}`} fill unoptimized sizes="50vw" className="object-contain" /><button type="button" disabled={busy} onClick={() => void remove(index)} aria-label={`Gỡ ảnh ưu đãi ${index + 1}`} className="absolute right-2 top-2 flex h-10 w-10 items-center justify-center rounded-full bg-black/75 text-white shadow transition hover:bg-black focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-50 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100"><FontAwesomeIcon icon={faTrashCan} aria-hidden="true" /></button></>}<label className={`absolute flex cursor-pointer items-center justify-center rounded-full shadow transition focus-within:opacity-100 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary ${busy ? "pointer-events-none opacity-50" : ""} ${url ? "right-14 top-2 h-10 w-10 bg-black/75 text-white hover:bg-black md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100" : "left-1/2 top-1/2 h-14 w-14 -translate-x-1/2 -translate-y-1/2 bg-primary text-xl text-primary-foreground hover:opacity-90"}`}><FontAwesomeIcon icon={faPlus} aria-hidden="true" /><input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} aria-label={`${url ? "Thay" : "Thêm"} ảnh ưu đãi ${index + 1}`} className="sr-only" onChange={event => { const file = event.target.files?.[0]; event.target.value = ""; if (file) void upload(index, file); }} /></label>{busy && <span role="status" className="sr-only">Đang lưu ảnh...</span>}</div></section>)}</div>}</div>;
}
