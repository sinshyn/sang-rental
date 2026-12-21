"use client";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/services/api-client";
import { NotificationService } from "@/services/notification-service";
import { MoneyInput } from "@/components/money-input";

type Price = { dailyRate: string; effectiveFromUtc: string; effectiveToUtc: string | null };
type Policy = { firstThresholdMinutes: number; firstPercent: string; secondThresholdMinutes: number; secondPercent: string };
type Pricing = { name: string; rowVersion: string; prices: Price[]; policy: Policy | null };
function formatMoney(value: string) {
  const [integer, fraction] = value.split(".");
  return integer.replace(/\B(?=(\d{3})+(?!\d))/g, ".") + (fraction && /[1-9]/.test(fraction) ? `,${fraction.replace(/0+$/, "")}` : "");
}
function formatDate(value: string) {
  return new Date(value.endsWith("Z") ? value : `${value}Z`).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
}
export function ModelPricing({ id, embedded = false }: { id: string; embedded?: boolean }) {
  const [data, setData] = useState<Pricing | null>(null);
  const [error, setError] = useState("");
  const [custom, setCustom] = useState(false);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const path = `/api/admin/catalog/management/models/${id}`;
  const refresh = useCallback(async () => { const result = await apiRequest<Pricing>(`${path}/pricing`); setData(result); setCustom(result.policy !== null); }, [path]);
  useEffect(() => { let active = true; apiRequest<Pricing>(`${path}/pricing`).then(x => { if (active) { setData(x); setCustom(x.policy !== null); } }).catch(() => { if (active) setError("Không thể tải giá và phụ thu."); }); return () => { active = false; }; }, [path]);
  async function save(event: FormEvent<HTMLFormElement>, kind: "price" | "surcharge") {
    event.preventDefault(); if (!data || lock.current) return;
    lock.current = true; setBusy(true); setError("");
    const form = new FormData(event.currentTarget); const val = (name: string) => String(form.get(name) ?? "");
    const body = kind === "price" ? { rate: val("rate") } : { firstMinutes: custom ? Number(val("firstMinutes")) : null, firstPercent: custom ? val("firstPercent") : null, secondMinutes: custom ? Number(val("secondMinutes")) : null, secondPercent: custom ? val("secondPercent") : null };
    try { await apiRequest(`${path}/${kind}`, { method: "PUT", headers: { "Content-Type": "application/json", "If-Match": `"${data.rowVersion}"` }, body: JSON.stringify(body) }); await refresh(); await NotificationService.success("Đã lưu."); }
    catch { setError("Không thể lưu. Kiểm tra giá, ngưỡng hoặc tải lại nếu dữ liệu đã thay đổi."); }
    finally { lock.current = false; setBusy(false); }
  }
  const content = <> {error && <p role="alert" className="text-destructive">{error}</p>}{!data && !error && <p>Đang tải...</p>}{data && <div key={data.rowVersion} className="space-y-6"><h2 className="font-semibold">{data.name}</h2>
    <form className="space-y-3" onSubmit={e => void save(e, "price")}><MoneyInput label="Giá mỗi ngày (VND)" name="rate" defaultValue={data.prices.find(x => x.effectiveToUtc === null)?.dailyRate ?? ""} /><Button disabled={busy}>Lưu giá mới</Button></form>
    <details><summary>Lịch sử giá</summary><ul>{data.prices.map(p => <li key={p.effectiveFromUtc}>{formatMoney(p.dailyRate)} VND/ngày · Từ {formatDate(p.effectiveFromUtc)} · {p.effectiveToUtc ? `Đến ${formatDate(p.effectiveToUtc)}` : "Đang áp dụng"}</li>)}</ul></details>
    <form className="space-y-3" onSubmit={e => void save(e, "surcharge")}><label className="flex gap-2 text-sm"><input type="checkbox" checked={custom} onChange={e => setCustom(e.target.checked)} />Cấu hình ngưỡng riêng</label>{custom ? <div className="grid gap-3 sm:grid-cols-2"><Input label="Ngưỡng đầu (phút)" name="firstMinutes" type="number" min="1" max="1438" required defaultValue={data.policy?.firstThresholdMinutes} /><Input label="Phụ thu ngưỡng đầu (%)" name="firstPercent" type="number" min="0" max="100" step="0.01" required defaultValue={data.policy?.firstPercent} /><Input label="Ngưỡng tiếp theo (phút)" name="secondMinutes" type="number" min="1" max="1439" required defaultValue={data.policy?.secondThresholdMinutes} /><Input label="Phụ thu ngưỡng tiếp theo (%)" name="secondPercent" type="number" min="0" max="100" step="0.01" required defaultValue={data.policy?.secondPercent} /></div> : <p className="text-sm text-muted-foreground">Mỗi khoảng thời gian lẻ dương tính một ngày.</p>}<Button disabled={busy}>Lưu phụ thu</Button></form>
  </div>}</>;
  return embedded ? <section className="order-2 space-y-4">{content}</section> : <div className="space-y-5"><PageHeader title="Giá và phụ thu mẫu xe" /><Card><CardContent>{content}</CardContent></Card></div>;
}
