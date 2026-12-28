"use client";

import { useEffect, useState, type FormEvent } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCircleInfo, faFloppyDisk, faPlus, faRoute, faTrashCan } from "@fortawesome/free-solid-svg-icons";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiRequest, ApiError } from "@/services/api-client";
import { NotificationService } from "@/services/notification-service";

type Band = { maximumDistanceMeters: number | null; fee: number };
type Response = { bands: Band[]; version: string | null };
type Row = { km: string; fee: string };

export function DeliveryFeeSettings() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [version, setVersion] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  function apply(data: Response) {
    setRows(data.bands.map(b => ({ km: b.maximumDistanceMeters === null ? "" : String(b.maximumDistanceMeters / 1000), fee: String(b.fee) })));
    setVersion(data.version);
  }
  useEffect(() => { let active = true; apiRequest<Response>("/api/admin/delivery-fees").then(data => { if (active) apply(data); })
    .catch(() => { if (active) setError("Không thể tải phí giao xe."); }); return () => { active = false; }; }, []);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!rows || busy) return; setError("");
    let previous = -1;
    const bands: Band[] = [];
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]; const final = i === rows.length - 1;
      const meters = final ? null : Number(row.km) * 1000;
      const fee = Number(row.fee);
      if (!row.fee.trim() || !Number.isSafeInteger(fee) || fee < 0 || fee > 1_000_000_000
        || (!final && (!row.km.trim() || !Number.isSafeInteger(meters) || meters! <= previous))) {
        setError("Hãy nhập khoảng cách tăng dần và phí nguyên không âm cho từng mức."); return;
      }
      if (meters !== null) previous = meters;
      bands.push({ maximumDistanceMeters: meters, fee });
    }
    setBusy(true);
    try {
      await apiRequest("/api/admin/delivery-fees", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ bands, version }) });
      apply(await apiRequest<Response>("/api/admin/delivery-fees"));
      await NotificationService.success("Đã lưu phí giao xe.");
    } catch (failure) { setError(failure instanceof ApiError && failure.status === 409 ? "Cài đặt đã thay đổi. Hãy tải lại trang." : "Không thể lưu phí giao xe."); }
    finally { setBusy(false); }
  }
  function change(index: number, key: keyof Row, value: string) {
    setRows(current => current?.map((row, i) => i === index ? { ...row, [key]: value } : row) ?? null);
  }
  return <Card><CardHeader><CardTitle className="flex items-center gap-2 text-base"><FontAwesomeIcon icon={faRoute} aria-hidden="true" className="text-[#087ea4]" />Phí giao xe</CardTitle></CardHeader><CardContent>
    <p className="mb-4 text-sm leading-6 text-muted-foreground">Thiết lập phí theo quãng đường đến điểm nhận xe. Điểm trả không cộng phí.</p>
    <div className="mb-5 flex gap-3 rounded-xl border border-[#cce7ee] bg-[#f0fafc] p-4 text-sm leading-6 text-[#205469]"><FontAwesomeIcon icon={faCircleInfo} aria-hidden="true" className="mt-1 shrink-0 text-[#087ea4]" /><p>Nhập giới hạn khoảng cách tăng dần và phí tương ứng. Khoảng cách bằng giới hạn được tính vào mức đó; mức cuối áp dụng cho quãng đường vượt giới hạn trước. Nhập 0 đồng nếu miễn phí.</p></div>
    {error && <p role="alert" className="mb-4 text-sm text-destructive">{error}</p>}
    {rows && <form onSubmit={save} className="space-y-4"><div className="space-y-3">{rows.map((row, index) => {
      const final = index === rows.length - 1;
      const previous = index > 0 ? rows[index - 1].km.trim() : "";
      const range = index === 0 ? (final ? "Áp dụng cho mọi khoảng cách" : "Từ 0 km đến giới hạn bên dưới") : previous ? (final ? `Trên ${previous} km, không giới hạn` : `Trên ${previous} km đến giới hạn bên dưới`) : "Nhập giới hạn của mức trước để xác định khoảng cách";
      return <div key={index} className="rounded-xl border border-border bg-muted/20 p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3"><div><p className="text-sm font-semibold text-foreground">{final ? "Mức cuối" : `Mức ${index + 1}`}</p><p className="mt-1 text-xs leading-5 text-muted-foreground">{range}</p></div>{!final && <Button type="button" variant="ghost" disabled={busy} aria-label={`Xóa mức ${index + 1}`} onClick={() => setRows(current => current?.filter((_, i) => i !== index) ?? null)}><FontAwesomeIcon icon={faTrashCan} aria-hidden="true" className="mr-2 text-destructive" />Xóa mức</Button>}</div>
        <div className="grid gap-4 sm:grid-cols-2">{final ? <div className="space-y-1.5"><p className="text-sm font-medium leading-none text-foreground">Giới hạn khoảng cách</p><p className="flex h-9 items-center rounded-lg border border-border bg-background px-3 text-sm text-muted-foreground">Không giới hạn</p></div> : <Input id={`delivery-km-${index}`} label="Đến khoảng cách (km)" type="number" min="0" step="0.001" required disabled={busy} value={row.km} placeholder="Ví dụ: 10" onChange={event => change(index, "km", event.target.value)} />}
          <Input id={`delivery-fee-${index}`} label="Phí giao xe (đồng)" type="number" min="0" step="1" required disabled={busy} value={row.fee} placeholder="Ví dụ: 20000" onChange={event => change(index, "fee", event.target.value)} />
        </div>
      </div>;
    })}</div><div className="flex flex-wrap items-center gap-3 pt-1">
      <Button type="button" variant="outline" disabled={busy || rows.length >= 10} onClick={() => setRows(current => current ? [...current.slice(0, -1), { km: "", fee: "" }, current[current.length - 1]] : null)}><FontAwesomeIcon icon={faPlus} aria-hidden="true" className="mr-2" />Thêm mức khoảng cách</Button>
      <Button type="submit" isLoading={busy}><FontAwesomeIcon icon={faFloppyDisk} aria-hidden="true" className="mr-2" />Lưu phí giao xe</Button>
    </div></form>}
  </CardContent></Card>;
}
