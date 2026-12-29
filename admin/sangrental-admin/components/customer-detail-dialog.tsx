"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faUser, faXmark } from "@fortawesome/free-solid-svg-icons";
import { apiRequest, ApiError } from "@/services/api-client";

type Detail = { userName: string | null; email: string | null; fullName: string | null; phone: string | null; address: string | null; identityNumber: string | null; identityRestricted: boolean; profileAvailable: boolean; createdAtUtc: string | null; isActive: boolean };

export function CustomerDetailDialog({ id, onClose }: { id: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { if (dialog.current && !dialog.current.open) dialog.current.showModal(); }, []);
  useEffect(() => {
    const controller = new AbortController();
    apiRequest<Detail>(`/api/admin/customers/${encodeURIComponent(id)}`, { signal: controller.signal })
      .then(setDetail)
      .catch((cause: unknown) => { if (!controller.signal.aborted) setError(cause instanceof ApiError && cause.status === 404 ? "Không tìm thấy tài khoản khách hàng." : "Không thể tải thông tin khách hàng. Vui lòng thử lại."); });
    return () => controller.abort();
  }, [id]);
  const registration = detail?.createdAtUtc ? new Date(detail.createdAtUtc.endsWith("Z") ? detail.createdAtUtc : `${detail.createdAtUtc}Z`) : null;
  const fields = detail ? [
    ["Tài khoản", detail.userName], ["Họ tên", detail.fullName], ["Email", detail.email], ["Số điện thoại", detail.phone],
    ["Địa chỉ", detail.address], ["Số giấy tờ", detail.identityRestricted ? "Chỉ Admin được xem" : detail.identityNumber],
    ["Ngày đăng ký", registration && !Number.isNaN(registration.getTime()) ? new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" }).format(registration) : null],
    ["Trạng thái", detail.isActive ? "Đang hoạt động" : "Ngừng hoạt động"],
  ] : [];
  return <dialog ref={dialog} onClose={onClose} aria-labelledby="customer-detail-title" className="m-auto max-h-[90vh] w-[min(94vw,620px)] overflow-y-auto rounded-xl border border-slate-200 bg-white p-5 shadow-xl backdrop:bg-black/50">
    <div className="flex items-center justify-between gap-3"><h2 id="customer-detail-title" className="text-lg font-bold">Thông tin khách hàng</h2><button type="button" aria-label="Đóng" onClick={() => dialog.current?.close()} className="grid h-9 w-9 place-items-center rounded-full text-slate-600 hover:bg-slate-100"><FontAwesomeIcon icon={faXmark} aria-hidden="true" /></button></div>
    {error ? <p role="alert" className="mt-4 text-sm text-destructive">{error}</p> : !detail ? <p role="status" className="mt-4 text-sm text-muted-foreground">Đang tải thông tin...</p> : <><CustomerImage id={id} kind="avatar" label="Ảnh đại diện" restricted={detail.identityRestricted} />{!detail.profileAvailable && <p role="alert" className="mt-4 text-sm text-destructive">Không thể đọc hồ sơ được bảo vệ của khách hàng.</p>}<dl className="mt-4 divide-y divide-slate-100">{fields.map(([label, value]) => <div key={label} className="grid gap-1 py-3 text-sm sm:grid-cols-[160px_1fr]"><dt className="text-slate-500">{label}</dt><dd className="break-words font-medium text-slate-900">{value || "Chưa cập nhật"}</dd></div>)}</dl><div className="mt-5 grid gap-4 sm:grid-cols-2"><CustomerImage id={id} kind="identity" label="Ảnh CCCD" restricted={detail.identityRestricted} /><CustomerImage id={id} kind="license" label="Ảnh GPLX" restricted={detail.identityRestricted} /></div></>}
  </dialog>;
}

function CustomerImage({ id, kind, label, restricted }: { id: string; kind: "avatar" | "identity" | "license"; label: string; restricted: boolean }) {
  const [image, setImage] = useState<string | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "missing" | "error">("loading");
  useEffect(() => {
    if (restricted) return;
    const controller = new AbortController();
    let url: string | null = null;
    fetch(`/api/admin/customers/${encodeURIComponent(id)}/documents/${kind}`, { cache: "no-store", signal: controller.signal })
      .then(async response => { if (response.status === 404) return null; if (!response.ok || !response.headers.get("content-type")?.startsWith("image/")) throw new Error(); return response.blob(); })
      .then(blob => { if (controller.signal.aborted) return; if (!blob) { setStatus("missing"); return; } url = URL.createObjectURL(blob); setImage(url); setStatus("ready"); })
      .catch(() => { if (!controller.signal.aborted) setStatus("error"); });
    return () => { controller.abort(); if (url) URL.revokeObjectURL(url); };
  }, [id, kind, restricted]);
  const avatar = kind === "avatar";
  return <section className={avatar ? "mt-5 text-center" : "min-w-0"}><h3 className="mb-2 text-sm font-semibold text-slate-700">{label}</h3><div className={avatar ? "mx-auto flex h-[150px] w-[150px] items-center justify-center overflow-hidden rounded-full bg-slate-100 text-slate-400" : "flex aspect-[1.586/1] w-full items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50 p-2 text-center"}>
    {restricted ? <span className="px-2 text-xs text-slate-500">Chỉ Admin được xem</span> : status === "ready" && image ? <Image src={image} alt={label} width={600} height={400} unoptimized className={avatar ? "h-full w-full object-cover" : "h-full w-full object-contain"} /> : status === "loading" ? <span className="text-xs text-slate-500">Đang tải...</span> : status === "error" ? <span role="alert" className="text-xs text-destructive">Không thể tải ảnh</span> : avatar ? <FontAwesomeIcon icon={faUser} aria-label="Chưa có ảnh đại diện" className="text-4xl" /> : <span className="text-xs text-slate-500">Chưa có ảnh</span>}
  </div></section>;
}
