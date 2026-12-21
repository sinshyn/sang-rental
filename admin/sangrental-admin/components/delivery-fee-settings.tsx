"use client";

import { useEffect, useState, type FormEvent } from "react";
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
  return <Card><CardHeader><CardTitle>Phí giao xe</CardTitle></CardHeader><CardContent>
    <p className="mb-4 text-sm text-muted-foreground">Áp dụng theo quãng đường đến điểm nhận xe. Điểm trả không cộng phí.</p>
    {error && <p role="alert" className="mb-4 text-sm text-destructive">{error}</p>}
    {rows && <form onSubmit={save} className="space-y-4">{rows.map((row, index) => <div key={index} className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
      <Input id={`delivery-km-${index}`} label={index === rows.length - 1 ? "Mức còn lại" : `Đến khoảng cách (km) — mức ${index + 1}`}
        type="number" min="0" step="0.001" disabled={busy || index === rows.length - 1} value={index === rows.length - 1 ? "" : row.km}
        placeholder={index === rows.length - 1 ? "Không giới hạn" : undefined} onChange={event => change(index, "km", event.target.value)} />
      <Input id={`delivery-fee-${index}`} label={`Phí (đồng) — mức ${index + 1}`} type="number" min="0" step="1" required disabled={busy} value={row.fee}
        onChange={event => change(index, "fee", event.target.value)} />
      {index < rows.length - 1 && <Button type="button" variant="ghost" disabled={busy} onClick={() => setRows(current => current?.filter((_, i) => i !== index) ?? null)}>Xóa mức</Button>}
    </div>)}<div className="flex flex-wrap gap-3">
      <Button type="button" variant="outline" disabled={busy || rows.length >= 10} onClick={() => setRows(current => current ? [...current.slice(0, -1), { km: "", fee: "" }, current[current.length - 1]] : null)}>Thêm mức</Button>
      <Button type="submit" isLoading={busy}>Lưu phí giao</Button>
    </div></form>}
  </CardContent></Card>;
}
