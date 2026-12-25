"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faMotorcycle } from "@fortawesome/free-solid-svg-icons";
import { apiRequest } from "@/services/api-client";

type Result = { month: number; year: number; total: number; items: { modelId: string; name: string; rentals: number; imageId: string | null }[] };

export function DashboardTopModels() {
  const [data, setData] = useState<Result | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    const load = () => { void apiRequest<Result>("/api/admin/dashboard/top-rented-models").then(value => { if (active) { setData(value); setFailed(false); } }).catch(() => { if (active) { setData(null); setFailed(true); } }); };
    load(); const timer = window.setInterval(load, 60000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);
  return <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex items-start justify-between gap-3"><div><h2 className="text-base font-bold">Dòng xe chủ lực sinh lời cao</h2><p className="mt-1 text-xs text-slate-500">Tối đa 5 mẫu xe được thuê nhiều nhất tháng{data ? ` ${data.month}/${data.year}` : ""}; tính theo lượt thuê, không phải lợi nhuận thực tế.</p></div><Link href="/catalog/models" className="shrink-0 text-xs font-semibold text-blue-600 hover:underline">Xem tất cả ↗</Link></div>
    {failed && <p role="alert" className="mt-5 text-sm text-rose-700">Không thể tải thống kê. Vui lòng thử lại.</p>}
    {!data && !failed && <p className="mt-5 text-sm text-slate-500">Đang tải thống kê...</p>}
    {data && data.items.length === 0 && <p className="mt-5 text-sm text-slate-500">Chưa có lượt thuê phù hợp trong tháng.</p>}
    {data && data.items.length > 0 && <ol className="mt-5 divide-y divide-slate-100 border-t border-slate-100">{data.items.map(item => { const percent = data.total ? item.rentals / data.total * 100 : 0; return <li key={item.modelId} className="flex items-center gap-4 py-3"><ModelImage modelId={item.modelId} imageId={item.imageId} name={item.name} /><div className="min-w-0 flex-1"><h3 className="truncate text-sm font-semibold text-slate-900">{item.name}</h3><p className="mt-1 text-xs text-slate-500">{item.rentals} lượt thuê · {percent.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}%</p></div></li>; })}</ol>}
  </section>;
}

function ModelImage({ modelId, imageId, name }: { modelId: string; imageId: string | null; name: string }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const url = imageId ? `/api/admin/catalog/models/${encodeURIComponent(modelId)}/images/${encodeURIComponent(imageId)}/content` : null;
  return <div className="relative flex h-16 w-20 shrink-0 items-center justify-center overflow-hidden rounded-md bg-slate-100">{url && url !== failedUrl ? <Image src={url} alt={`Ảnh mẫu xe ${name}`} fill unoptimized sizes="80px" className="object-cover" onError={() => setFailedUrl(url)} /> : <FontAwesomeIcon icon={faMotorcycle} className="text-xl text-slate-400" aria-label="Chưa có ảnh" />}</div>;
}
