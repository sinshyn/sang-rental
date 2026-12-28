"use client";

import { useEffect, useState, type FormEvent } from "react";
import { faTrash } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { apiRequest, ApiError } from "@/services/api-client";
import { NotificationService } from "@/services/notification-service";

type Location = { name: string; fee: number };
type Locations = { locations: Location[]; version: string | null };
type LocationsResponse = { locations: (Location | string)[]; version: string | null };
function readLocations(result: LocationsResponse): { data: Locations; legacy: boolean } {
  if (!Array.isArray(result.locations) || result.locations.some(item => typeof item !== "string" && (typeof item !== "object" || item === null || typeof item.name !== "string" || typeof item.fee !== "number"))) throw new Error("Invalid locations response");
  return { data: { ...result, locations: result.locations.map(item => typeof item === "string" ? { name: item, fee: 0 } : item) }, legacy: result.locations.some(item => typeof item === "string") };
}
export function BookingLocations() {
  const [data, setData] = useState<Locations | null>(null);
  const [value, setValue] = useState("");
  const [fee, setFee] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [legacy, setLegacy] = useState(false);
  useEffect(() => { let active = true; apiRequest<LocationsResponse>("/api/admin/booking-locations").then(result => { const parsed = readLocations(result); if (active) { setData(parsed.data); setLegacy(parsed.legacy); } }).catch(() => { if (active) setError("Không thể tải danh sách địa điểm."); }); return () => { active = false; }; }, []);
  function add(event: FormEvent) {
    event.preventDefault();
    const location = value.trim();
    if (!location || !data) return;
    if (data.locations.length >= 50 || location.length > 400 || data.locations.some(x => x.name.toLocaleLowerCase("vi") === location.toLocaleLowerCase("vi"))) { setError("Địa điểm đã có trong danh sách hoặc vượt giới hạn."); return; }
    const amount = fee === "" ? 0 : Number(fee);
    if (!Number.isInteger(amount) || amount < 0 || amount > 100000000) { setError("Phí phải là số nguyên từ 0 đến 100.000.000 đồng."); return; }
    setData({ ...data, locations: [...data.locations, { name: location, fee: amount }] }); setValue(""); setFee(""); setError("");
  }
  async function save() {
    if (!data || busy || legacy) return;
    setBusy(true); setError("");
    try {
      await apiRequest("/api/admin/booking-locations", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      const parsed = readLocations(await apiRequest<LocationsResponse>("/api/admin/booking-locations"));
      setData(parsed.data); setLegacy(parsed.legacy);
      await NotificationService.success("Đã lưu địa điểm nhận và trả xe.");
    } catch (failure) { setError(failure instanceof ApiError && failure.status === 409 ? "Danh sách đã thay đổi. Hãy tải lại trang trước khi lưu." : "Không thể lưu danh sách địa điểm."); }
    finally { setBusy(false); }
  }
  return <Card><CardHeader><CardTitle>Địa điểm gợi ý</CardTitle></CardHeader><CardContent className="space-y-4">
    <p className="text-sm text-muted-foreground">Các địa điểm này được gợi ý cho cả nơi nhận và nơi trả. Khách vẫn có thể nhập địa chỉ khác.</p>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {legacy && <p role="alert" className="text-sm text-destructive">API đang dùng phiên bản cũ, chưa hỗ trợ phí giao xe. Hãy khởi động lại backend với phiên bản mới rồi tải lại trang trước khi chỉnh sửa.</p>}
    {data && <><form onSubmit={add} className="flex flex-wrap gap-2"><label htmlFor="new-location" className="sr-only">Địa điểm mới</label><input id="new-location" value={value} onChange={event => setValue(event.target.value)} maxLength={400} disabled={busy} placeholder="Nhập địa điểm mới" className="min-w-56 flex-1 rounded-md border px-3 py-2 text-sm" /><label htmlFor="new-location-fee" className="sr-only">Phí giao xe (đồng)</label><input id="new-location-fee" type="number" min="0" max="100000000" step="1" value={fee} onChange={event => setFee(event.target.value)} disabled={busy} placeholder="Phí giao xe (đồng)" className="w-48 rounded-md border px-3 py-2 text-sm" /><Button type="submit" disabled={busy || !value.trim()}>Thêm</Button></form>
      <p className="text-xs text-muted-foreground">Để trống hoặc nhập 0 nếu miễn phí. Phí chỉ tính tại nơi nhận xe.</p>
      <div className="overflow-x-auto rounded-xl border border-border"><table className="admin-data-table data-table w-full min-w-[480px] table-fixed text-left text-sm"><colgroup><col className="w-1/2" /><col className="w-1/4" /><col className="w-1/4" /></colgroup><thead><tr className="border-b border-border"><th scope="col" className="px-3 py-2 font-semibold">Địa điểm</th><th scope="col" className="px-3 py-2 font-semibold">Phí giao xe</th><th scope="col" className="px-3 py-2 text-center font-semibold">Thao tác</th></tr></thead><tbody className="divide-y">{data.locations.map(location => <tr key={location.name}><td className="break-words px-3 py-2">{location.name}</td><td className="px-3 py-2">{location.fee.toLocaleString("vi-VN")} đ</td><td className="px-3 py-2 text-center"><Button type="button" variant="ghost" disabled={busy} aria-label={`Bỏ ${location.name}`} title="Bỏ địa điểm" onClick={() => setData({ ...data, locations: data.locations.filter(x => x !== location) })}><FontAwesomeIcon icon={faTrash} aria-hidden="true" className="text-red-500" /></Button></td></tr>)}</tbody></table></div>
      <Button type="button" disabled={legacy} isLoading={busy} onClick={() => void save()}>Lưu danh sách</Button></>}
  </CardContent></Card>;
}
