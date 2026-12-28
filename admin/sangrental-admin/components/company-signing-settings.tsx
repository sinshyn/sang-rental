"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import Image from "next/image";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faImage, faPlus, faXmark } from "@fortawesome/free-solid-svg-icons";
import { apiRequest, ApiError } from "@/services/api-client";

type AssetResponse = { configured: boolean; asset: { id: string; combined: boolean } | null };

export type CompanySigningSettingsHandle = { savePending: () => Promise<void> };

export const CompanySigningSettings = forwardRef<CompanySigningSettingsHandle, { disabled: boolean }>(function CompanySigningSettings({ disabled }, ref) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [current, setCurrent] = useState<AssetResponse | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [hiddenCurrent, setHiddenCurrent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    let active = true;
    apiRequest<AssetResponse>("/api/admin/handover-signing-assets/current")
      .then(value => { if (active) { setCurrent(value); setAvailable(true); } })
      .catch((failure: unknown) => { if (active) setError(failure instanceof ApiError && failure.status === 503 ? "Chức năng lưu chữ ký và dấu mộc chưa được bật." : "Không thể tải cấu hình. Vui lòng kiểm tra kết nối và quyền truy cập."); });
    return () => { active = false; };
  }, []);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  function chooseFile(selected: File | null) {
    if (!selected || !available || busy || disabled) return;
    setError("");
    setFile(selected);
    setPreview(URL.createObjectURL(selected));
  }
  useImperativeHandle(ref, () => ({ async savePending() {
    if (!file) return;
    setBusy(true); setError("");
    try {
      const data = new FormData(); data.set("image", file);
      const result = await apiRequest<{ id: string }>("/api/admin/handover-signing-assets/", { method: "POST", body: data });
      setCurrent({ configured: true, asset: { id: result.id, combined: true } });
      setHiddenCurrent(false); setFile(null); setPreview(null);
      if (inputRef.current) inputRef.current.value = "";
    } catch (failure) {
      setError(failure instanceof ApiError && failure.status === 400 ? "Ảnh không hợp lệ. Vui lòng chọn ảnh PNG." : "Không thể xác minh kết quả lưu ảnh. Hãy tải lại trang để kiểm tra trước khi thử lại.");
      throw failure;
    } finally { setBusy(false); }
  } }), [file]);
  const currentUrl = current?.asset ? `/api/admin/handover-signing-assets/${encodeURIComponent(current.asset.id)}/signature` : null;
  const visibleUrl = preview || (!hiddenCurrent ? currentUrl : null);
  function clearImage() {
    setFile(null); setPreview(null); setHiddenCurrent(true); setError("");
    if (inputRef.current) inputRef.current.value = "";
  }
  return <div className="min-w-0 space-y-2">
    <h2 className="text-sm font-medium"><FontAwesomeIcon icon={faImage} aria-hidden="true" className="mr-2 h-4 w-4 text-muted-foreground" />Chữ ký và dấu mộc công ty</h2>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <div className="flex min-h-32 flex-wrap items-center gap-4 rounded-lg border border-dashed border-input p-4">
      <div className="group relative h-24 w-36 shrink-0"><label className={`flex h-full w-full flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border border-border bg-muted/40 p-2 text-center text-sm font-medium text-muted-foreground focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary ${available && !busy ? "cursor-pointer hover:border-primary hover:text-primary" : "cursor-not-allowed opacity-60"}`}>
        <input ref={inputRef} type="file" accept="image/png,.png" disabled={!available || busy || disabled} onChange={event => chooseFile(event.target.files?.[0] ?? null)} className="sr-only" aria-label="Chọn ảnh chữ ký và dấu mộc" />
        {visibleUrl ? <Image src={visibleUrl} alt={preview ? "Ảnh chữ ký và dấu mộc đã chọn" : "Ảnh chữ ký đang sử dụng"} width={128} height={80} unoptimized className="h-full w-full rounded-lg object-contain" /> : <><FontAwesomeIcon icon={faPlus} aria-hidden="true" className="h-5 w-5" /><span>Chọn ảnh</span></>}
      </label>{visibleUrl && <button type="button" aria-label="Bỏ ảnh chữ ký và dấu mộc" title="Bỏ ảnh" disabled={busy || disabled} onClick={clearImage} className="absolute -right-2 -top-2 flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background text-foreground shadow-md transition-opacity focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"><FontAwesomeIcon icon={faXmark} aria-hidden="true" className="h-4 w-4" /></button>}</div>
      {!preview && !hiddenCurrent && currentUrl && !current?.asset?.combined && <Image src={`/api/admin/handover-signing-assets/${encodeURIComponent(current!.asset!.id)}/seal`} alt="Dấu mộc đang sử dụng" width={128} height={80} unoptimized className="h-24 w-36 rounded-xl border border-border bg-muted/40 object-contain p-2" />}
      <div className="min-w-0 space-y-1"><p className="text-xs text-muted-foreground">{busy && file ? `Đang lưu: ${file.name}` : file ? "Ảnh mới sẽ được lưu khi bấm Lưu cài đặt." : hiddenCurrent && current?.configured ? "Ảnh đã lưu vẫn được sử dụng cho đến khi chọn và lưu ảnh mới." : "Ảnh PNG chứa cả chữ ký và dấu mộc."}</p></div>
    </div>
  </div>;
});
