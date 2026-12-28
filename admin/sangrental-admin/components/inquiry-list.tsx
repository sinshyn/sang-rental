"use client";

import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowsRotate } from "@fortawesome/free-solid-svg-icons";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Pagination } from "@/components/ui/pagination";
import { apiRequest } from "@/services/api-client";

type Inquiry = { id: string; customerName: string; phone: string; vehicleInterest: string; pickupLocation: string; note: string; createdAtUtc: string };
type Result = { items: Inquiry[]; hasNext: boolean };
export function InquiryList() {
  const [page, setPage] = useState(1); const [pageSize, setPageSize] = useState(15);
  const [data, setData] = useState<Result | null>(null); const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  useEffect(() => { const refresh = () => setRevision(value => value + 1); window.addEventListener("focus", refresh); return () => window.removeEventListener("focus", refresh); }, []);
  useEffect(() => { let active = true; apiRequest<Result>(`/api/admin/inquiries?page=${page}&pageSize=${pageSize}`).then(result => { if (active) { setData(result); setError(""); } }).catch(() => { if (active) { setData(null); setError("Không thể tải yêu cầu liên hệ."); } }); return () => { active = false; }; }, [page, pageSize, revision]);
  return <div className="space-y-5"><PageHeader title="Yêu cầu liên hệ" description="Danh sách khách hàng đã gửi yêu cầu tư vấn từ trang chủ." /><button type="button" onClick={() => { setPage(1); setRevision(value => value + 1); }} aria-label="Tải lại danh sách" title="Tải lại danh sách" className="rounded-lg border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground hover:bg-muted"><FontAwesomeIcon icon={faArrowsRotate} aria-hidden="true" /></button><Card><CardContent>{error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {data && <><div className="overflow-x-auto rounded-xl border border-border"><table className="admin-data-table data-table w-full text-left text-sm"><thead ><tr className="border-b border-border"><th>Khách hàng</th><th>Phương tiện quan tâm</th><th>Địa điểm nhận</th><th>Ghi chú</th><th>Thời gian gửi</th></tr></thead><tbody>{data.items.map(item => <tr key={item.id} className="border-b border-border [&_td]:px-3 [&_td]:py-3"><td><div>{item.customerName}</div><a href={`tel:${item.phone}`} className="text-primary">{item.phone}</a></td><td>{item.vehicleInterest || "—"}</td><td className="whitespace-pre-wrap">{item.pickupLocation || "—"}</td><td className="whitespace-pre-wrap">{item.note || "—"}</td><td>{new Date(item.createdAtUtc.endsWith("Z") ? item.createdAtUtc : `${item.createdAtUtc}Z`).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}</td></tr>)}</tbody></table></div>{data.items.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">Chưa có yêu cầu liên hệ.</p>}<Pagination page={page} pageSize={pageSize} hasNext={data.hasNext} onPageChange={setPage} onPageSizeChange={size => { setPageSize(size); setPage(1); }} /></>}
  </CardContent></Card></div>;
}
