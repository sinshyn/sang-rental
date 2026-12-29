"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBuilding, faClock, faEnvelope, faImage, faLocationDot, faPhone, faLink, faPlus, faXmark } from "@fortawesome/free-solid-svg-icons";
import { faFacebook, faInstagram, faYoutube } from "@fortawesome/free-brands-svg-icons";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { PageHeader } from "@/components/layout/page-header";
import { CompanySigningSettings, type CompanySigningSettingsHandle } from "@/components/company-signing-settings";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiRequest, ApiError } from "@/services/api-client";
import { NotificationService } from "@/services/notification-service";

type Settings = { companyName: string; taxCode: string; logoUrl: string; faviconUrl: string; facebookUrl: string; youtubeUrl: string; instagramUrl: string; hotline: string; zaloUrl: string; email: string; openingHours: string; address: string; displayAddress: string; offerOneTag: string; offerOneTitle: string; offerOneDescription: string; offerTwoTag: string; offerTwoTitle: string; offerTwoDescription: string; offerOnePercent: number | null; offerTwoPercent: number | null };
type Response = { settings: Settings | null; version: string | null };
const fields: { key: Exclude<keyof Settings, "offerOnePercent" | "offerTwoPercent">; label: string; icon: IconDefinition; type?: string }[] = [
  { key: "companyName", label: "Tên công ty", icon: faBuilding },
  { key: "taxCode", label: "Mã số thuế", icon: faBuilding },
  { key: "facebookUrl", label: "Liên kết Facebook", icon: faFacebook, type: "url" }, { key: "youtubeUrl", label: "Liên kết YouTube", icon: faYoutube, type: "url" },
  { key: "instagramUrl", label: "Liên kết Instagram", icon: faInstagram, type: "url" }, { key: "hotline", label: "Hotline", icon: faPhone, type: "tel" },
  { key: "zaloUrl", label: "Liên kết Zalo", icon: faLink, type: "url" }, { key: "email", label: "Email", icon: faEnvelope, type: "email" },
  { key: "openingHours", label: "Thời gian mở cửa", icon: faClock }, { key: "address", label: "Địa chỉ hoặc liên kết Google Maps", icon: faLocationDot },
  { key: "displayAddress", label: "Địa chỉ hiển thị trên trang chủ", icon: faLocationDot },
];
const showHomeOfferSettings = false;
const empty: Settings = { companyName: "", taxCode: "", logoUrl: "", faviconUrl: "", facebookUrl: "", youtubeUrl: "", instagramUrl: "", hotline: "", zaloUrl: "", email: "", openingHours: "", address: "", displayAddress: "", offerOneTag: "", offerOneTitle: "", offerOneDescription: "", offerTwoTag: "", offerTwoTitle: "", offerTwoDescription: "", offerOnePercent: 5, offerTwoPercent: 20 };

export function SystemSettingsForm({ isAdmin }: { isAdmin: boolean }) {
  const router = useRouter();
  const [brevo, setBrevo] = useState<{ configured: boolean; version: string | null; senderEmail: string | null; senderName: string | null } | null>(null);
  const [senderEmail, setSenderEmail] = useState("");
  const [senderName, setSenderName] = useState("");
  const [testRecipient, setTestRecipient] = useState("");
  const [testBusy, setTestBusy] = useState(false);
  const [testResult, setTestResult] = useState("");
  const [brevoKey, setBrevoKey] = useState("");
  const [brevoBusy, setBrevoBusy] = useState(false);
  const [brevoError, setBrevoError] = useState("");
  const [brevoLoadError, setBrevoLoadError] = useState(false);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [version, setVersion] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [changedOffers, setChangedOffers] = useState({ offerOnePercent: false, offerTwoPercent: false });
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [faviconPreview, setFaviconPreview] = useState<string | null>(null);
  const uploadLock = useRef(false);
  const companySigningRef = useRef<CompanySigningSettingsHandle>(null);
  const [error, setError] = useState("");
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  useEffect(() => () => { if (faviconPreview) URL.revokeObjectURL(faviconPreview); }, [faviconPreview]);
  useEffect(() => { let active = true; apiRequest<Response>("/api/admin/system-settings").then(data => { if (active) { setSettings(data.settings ? { ...data.settings, offerOnePercent: data.settings.offerOnePercent ?? 5, offerTwoPercent: data.settings.offerTwoPercent ?? 20 } : empty); setVersion(data.version); } }).catch(() => { if (active) setError("Không thể tải cài đặt hệ thống."); }); return () => { active = false; }; }, []);
  useEffect(() => { let active = true; apiRequest<{ configured: boolean; version: string | null; senderEmail: string | null; senderName: string | null }>("/api/admin/system-settings/brevo").then(data => { if (active) { setBrevo(data); setSenderEmail(data.senderEmail ?? ""); setSenderName(data.senderName ?? ""); } }).catch(() => { if (active) setBrevoLoadError(true); }); return () => { active = false; }; }, []);
  async function saveBrevo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!brevo || brevoBusy) return;
    setBrevoBusy(true); setBrevoError(""); setTestResult("");
    try {
      await apiRequest("/api/admin/system-settings/brevo", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ apiKey: brevoKey || null, senderEmail, senderName, version: brevo.version }) });
      setBrevoKey("");
      setBrevo(await apiRequest<{ configured: boolean; version: string | null; senderEmail: string | null; senderName: string | null }>("/api/admin/system-settings/brevo"));
      await NotificationService.success("Đã lưu cấu hình Brevo.");
    } catch (failure) { setBrevoError(failure instanceof ApiError && failure.status === 409 ? "Cấu hình đã thay đổi. Hãy tải lại trang." : "Không thể xác nhận kết quả lưu. Hãy tải lại trang và kiểm tra trạng thái."); }
    finally { setBrevoBusy(false); }
  }
  async function sendTest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (testBusy) return;
    setTestBusy(true); setTestResult("");
    try {
      const result = await apiRequest<{ status: string }>("/api/admin/system-settings/brevo/test", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ requestId: crypto.randomUUID(), recipient: testRecipient }) });
      setTestResult(result.status === "Accepted" ? "Brevo đã tiếp nhận thư. Hãy kiểm tra hộp thư đến và thư rác." : result.status === "Rejected" ? "Brevo từ chối yêu cầu. Hãy kiểm tra key và tài khoản Brevo." : result.status === "Pending" ? "Thư đang chờ xử lý. Hãy kiểm tra cấu hình và worker outbox." : "Chưa xác định được kết quả gửi. Hãy kiểm tra Brevo và hộp thư trước khi gửi lại.");
    } catch { setTestResult("Không xác định được kết quả. Hãy kiểm tra Brevo và hộp thư trước khi gửi lại."); }
    finally { setTestBusy(false); }
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!settings || busy || uploadLock.current) return; setBusy(true); setError("");
    try {
      await apiRequest("/api/admin/system-settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...settings, version, ...(!showHomeOfferSettings && { offerOneTag: undefined, offerOneTitle: undefined, offerOneDescription: undefined, offerTwoTag: undefined, offerTwoTitle: undefined, offerTwoDescription: undefined }), updateOfferOnePercent: showHomeOfferSettings && changedOffers.offerOnePercent, updateOfferTwoPercent: showHomeOfferSettings && changedOffers.offerTwoPercent }) });
      const data = await apiRequest<Response>("/api/admin/system-settings");
      window.dispatchEvent(new CustomEvent("sangrental:logo-updated", { detail: data.settings?.logoUrl || null }));
      const taxCodeSaved = data.settings != null && (data.settings.taxCode ?? "") === settings.taxCode.trim();
      const faviconSaved = data.settings != null && (data.settings.faviconUrl ?? "") === (settings.faviconUrl ?? "");
      setSettings(data.settings ? { ...data.settings, taxCode: taxCodeSaved ? (data.settings.taxCode ?? "") : settings.taxCode, offerOnePercent: data.settings.offerOnePercent ?? 5, offerTwoPercent: data.settings.offerTwoPercent ?? 20 } : { ...empty, taxCode: settings.taxCode }); setVersion(data.version); setPreview(null); setChangedOffers({ offerOnePercent: false, offerTwoPercent: false });
      if (!taxCodeSaved) { setError("Chưa xác nhận lưu mã số thuế. Hãy kiểm tra phiên bản API và cơ sở dữ liệu trước khi thử lại."); return; }
      if (!faviconSaved) { setError("Chưa xác nhận lưu favicon. Hãy kiểm tra phiên bản API và cơ sở dữ liệu trước khi thử lại."); return; }
      setFaviconPreview(null);
      router.refresh();
      try { await companySigningRef.current?.savePending(); }
      catch { setError("Cài đặt hệ thống đã được lưu, nhưng chưa xác nhận lưu ảnh chữ ký và dấu mộc. Hãy kiểm tra thông báo tại ảnh."); return; }
      await NotificationService.success("Đã lưu cài đặt hệ thống.");
    } catch (failure) { setError(failure instanceof ApiError && failure.status === 409 ? "Cài đặt đã thay đổi. Hãy tải lại trang trước khi lưu." : "Không thể xác nhận kết quả lưu. Hãy kiểm tra lại cài đặt trước khi thử lại."); }
    finally { setBusy(false); }
  }
  async function uploadLogo(file: File, target: "logoUrl" | "faviconUrl" = "logoUrl") {
    if (uploadLock.current || busy) return;
    uploadLock.current = true; setUploading(true); setError("");
    try {
      const data = new FormData(); data.set("upload", file); if (target === "faviconUrl") data.set("target", "favicon");
      const result = await apiRequest<{ url: string }>("/api/admin/system-settings/logo", { method: "POST", body: data });
      if (!(target === "faviconUrl" ? /^\/media\/system-logo\/[0-9]{4}\/[0-9]{2}\/[0-9]{2}\/[a-f0-9]{32}\.(webp|jpg|ico)$/ : /^\/media\/system-logo\/[0-9]{4}\/[0-9]{2}\/[0-9]{2}\/[a-f0-9]{32}\.(webp|jpg)$/).test(result.url)) throw new Error("Invalid logo URL");
      if (target === "faviconUrl") setFaviconPreview(URL.createObjectURL(file)); else setPreview(URL.createObjectURL(file));
      setSettings(current => current ? { ...current, [target]: result.url } : current);
    } catch { setError(target === "faviconUrl" ? "Không thể tải favicon. Hãy chọn ảnh ICO, JPG, PNG hoặc WebP hợp lệ và thử lại." : "Không thể tải ảnh. Hãy chọn ảnh JPG, PNG hoặc WebP và thử lại."); }
    finally { uploadLock.current = false; setUploading(false); }
  }
  return <div className="space-y-5"><PageHeader title="Cài đặt hệ thống" /><Card><CardContent>
    {error && <p role="alert" className="mb-4 text-sm text-destructive">{error}</p>}
    {settings && <form onSubmit={save} className="space-y-5"><div className="grid gap-4 sm:grid-cols-2">{fields.map(field => <Input key={field.key} label={field.label} icon={<FontAwesomeIcon icon={field.icon} aria-hidden="true" className="h-4 w-4" />} type={field.type ?? "text"} maxLength={field.key === "displayAddress" ? 500 : field.key === "taxCode" ? 50 : undefined} value={settings[field.key] ?? ""} disabled={busy || uploading} onChange={event => setSettings({ ...settings, [field.key]: event.target.value })} />)}</div>
      {showHomeOfferSettings && <section className="space-y-4 border-t pt-5"><h2 className="text-base font-semibold">Nội dung hai ô ưu đãi trên trang chủ</h2><p className="text-sm text-muted-foreground">Mức giảm tại đây chỉ dùng để hiển thị; ưu đãi áp dụng khi đặt xe phải được cấu hình riêng trong Voucher. Khi chưa cấu hình, trang chủ hiển thị 5% và 20% dưới dạng mẫu.</p><p className="text-xs text-muted-foreground">Dùng {'{percent}'} trong tiêu đề hoặc mô tả để tự cập nhật mức giảm.</p><div className="grid gap-4 sm:grid-cols-2">{([ ["offerOneTag", "Ô 1: Nhãn", 200], ["offerTwoTag", "Ô 2: Nhãn", 200], ["offerOneTitle", "Ô 1: Tiêu đề", 200], ["offerTwoTitle", "Ô 2: Tiêu đề", 200], ["offerOneDescription", "Ô 1: Mô tả", 500], ["offerTwoDescription", "Ô 2: Mô tả", 500] ] as const).map(([key, label, maxLength]) => <Input key={key} label={label} maxLength={maxLength} value={settings[key] ?? ""} disabled={busy || uploading} onChange={event => setSettings({ ...settings, [key]: event.target.value })} />)}{([ ["offerOnePercent", "Ô 1: Mức giảm (%)"], ["offerTwoPercent", "Ô 2: Mức giảm (%)"] ] as const).map(([key, label]) => <Input key={key} label={label} type="number" min={0} max={100} step="0.01" placeholder="Ví dụ: 5" value={settings[key] ?? ""} disabled={busy || uploading} onChange={event => { setChangedOffers(current => ({ ...current, [key]: true })); setSettings({ ...settings, [key]: event.target.value === "" ? null : event.target.valueAsNumber }); }} />)}</div></section>}
      <div className="grid gap-4 lg:grid-cols-2"><div className="min-w-0 space-y-2">
        <p className="text-sm font-medium"><FontAwesomeIcon icon={faImage} aria-hidden="true" className="mr-2 h-4 w-4 text-muted-foreground" />Logo công ty</p>
        <div className="flex flex-wrap items-center gap-4 rounded-lg border border-dashed border-input p-4">
          {preview || settings.logoUrl ? <div className="group relative h-24 w-36 rounded-xl border border-border bg-muted/40 p-2">
            <Image src={preview || settings.logoUrl} alt="Xem trước logo công ty" width={128} height={80} unoptimized className="h-full w-full rounded-lg object-contain" />
            <button type="button" aria-label="Xóa logo công ty" title="Xóa logo" disabled={busy || uploading} onClick={() => { setSettings({ ...settings, logoUrl: "" }); setPreview(null); }} className="absolute -right-2 -top-2 flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background text-foreground shadow-md transition-opacity focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"><FontAwesomeIcon icon={faXmark} aria-hidden="true" className="h-4 w-4" /></button>
          </div> : <label className={`flex h-24 w-36 flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-input bg-muted/30 text-sm font-medium text-muted-foreground transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary ${busy || uploading ? "cursor-not-allowed opacity-50" : "cursor-pointer hover:border-primary hover:text-primary"}`}>
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" aria-label="Thêm logo công ty" disabled={busy || uploading} onChange={event => { const file = event.target.files?.[0]; event.target.value = ""; if (file) void uploadLogo(file); }} />
            <FontAwesomeIcon icon={faPlus} aria-hidden="true" className="h-5 w-5" /><span>Thêm logo</span>
          </label>}
          <div className="space-y-1"><p className="text-xs text-muted-foreground">JPG, PNG hoặc WebP. Bấm Lưu cài đặt để áp dụng thay đổi.</p>{uploading && <p role="status" className="text-xs">Đang tải ảnh...</p>}</div>
        </div>
        <p className="pt-3 text-sm font-medium"><FontAwesomeIcon icon={faImage} aria-hidden="true" className="mr-2 h-4 w-4 text-muted-foreground" />Favicon website và quản trị</p>
        <div className="flex flex-wrap items-center gap-4 rounded-lg border border-dashed border-input p-4">
          {faviconPreview || settings.faviconUrl ? <div className="group relative h-24 w-24 rounded-xl border border-border bg-muted/40 p-2">
            <Image src={faviconPreview || settings.faviconUrl} alt="Xem trước favicon" width={80} height={80} unoptimized className="h-full w-full rounded-lg object-contain" />
            <button type="button" aria-label="Xóa favicon" title="Xóa favicon" disabled={busy || uploading} onClick={() => { setSettings({ ...settings, faviconUrl: "" }); setFaviconPreview(null); }} className="absolute -right-2 -top-2 flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background text-foreground shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50"><FontAwesomeIcon icon={faXmark} aria-hidden="true" className="h-4 w-4" /></button>
          </div> : <label className="flex h-24 w-24 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-input bg-muted/30 text-sm font-medium text-muted-foreground focus-within:outline-2 focus-within:outline-primary">
            <input type="file" accept=".ico,image/x-icon,image/vnd.microsoft.icon,image/jpeg,image/png,image/webp" className="sr-only" aria-label="Thêm favicon" disabled={busy || uploading} onChange={event => { const file = event.target.files?.[0]; event.target.value = ""; if (file) void uploadLogo(file, "faviconUrl"); }} />
            <FontAwesomeIcon icon={faPlus} aria-hidden="true" className="h-5 w-5" /><span>Thêm ảnh</span>
          </label>}
          <p className="text-xs text-muted-foreground">ICO, JPG, PNG hoặc WebP; nên dùng ảnh vuông. Bấm Lưu cài đặt để áp dụng.</p>
        </div>
      </div>{isAdmin && <CompanySigningSettings ref={companySigningRef} disabled={busy || uploading} />}</div>
      <Button type="submit" isLoading={busy} disabled={uploading}>Lưu cài đặt</Button></form>}
  </CardContent></Card><Card><CardContent><div className="space-y-5">
    {!brevo && <><h2 className="text-base font-semibold">Brevo HTTP API</h2><p role={brevoLoadError ? "alert" : "status"} className="text-sm text-muted-foreground">{brevoLoadError ? "Không tải được cấu hình Brevo. Kiểm tra quyền Admin, API đang chạy phiên bản mới và môi trường Development, sau đó tải lại trang." : "Đang tải cấu hình Brevo..."}</p></>}
    {brevo && <>
    <form onSubmit={saveBrevo} className="space-y-4">
      <h2 className="text-base font-semibold">Brevo HTTP API</h2>
      <p className="text-sm text-muted-foreground">{brevo.configured ? "Đã lưu key trên máy phát triển." : "Chưa lưu key trên máy phát triển."} Email người gửi phải được xác minh trong Brevo.</p>
      <Input label="Brevo API key" type="password" value={brevoKey} minLength={8} maxLength={512} required={!brevo.configured} autoComplete="off" disabled={brevoBusy} onChange={event => setBrevoKey(event.target.value)} />
      {brevo.configured && <p className="text-xs text-muted-foreground">Để trống key nếu không muốn thay đổi.</p>}
      <Input label="Email người gửi (From)" type="email" value={senderEmail} maxLength={254} required disabled={brevoBusy} onChange={event => setSenderEmail(event.target.value)} />
      <Input label="Tên người gửi" value={senderName} maxLength={100} required disabled={brevoBusy} onChange={event => setSenderName(event.target.value)} />
      {brevoError && <p role="alert" className="text-sm text-destructive">{brevoError}</p>}
      <Button type="submit" isLoading={brevoBusy}>Lưu cấu hình Brevo</Button>
    </form>
    <form onSubmit={sendTest} className="space-y-4 border-t pt-4">
      <Input label="Email nhận thử" type="email" value={testRecipient} maxLength={254} required disabled={testBusy} onChange={event => setTestRecipient(event.target.value)} />
      <Button type="submit" isLoading={testBusy} disabled={!brevo.configured || brevoBusy}>Gửi mail thử</Button>
      {testResult && <p role="status" className="text-sm">{testResult}</p>}
    </form>
    </>}
  </div></CardContent></Card></div>;
}
