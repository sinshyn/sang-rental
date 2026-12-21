"use client";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/services/api-client";
import { NotificationService } from "@/services/notification-service";
import { vietnamTime } from "@/lib/vietnam-time";
import { Pagination } from "@/components/ui/pagination";
type Task = { id: string; title: string; status: string; note: string | null; skipReason: string | null; rowVersion: string };
type Episode = { id: string; vehicleId: string; status: string; scheduledStartUtc: string; reason: string; actualEndUtc: string | null; rowVersion: string; tasks: Task[] };
export function MaintenanceDetail({ id }: { id: string }) {
  const base = `/api/admin/fleet/maintenance/${id}`; const [episode, setEpisode] = useState<Episode | null>(null); const [error, setError] = useState(""); const [busy, setBusy] = useState(false); const lock = useRef(false);
  const [taskPage, setTaskPage] = useState(1); const [taskPageSize, setTaskPageSize] = useState(15);
  const load = useCallback(async () => { setEpisode(await apiRequest<Episode>(`${base}/detail`)); }, [base]);
  useEffect(() => { let active = true; apiRequest<Episode>(`${base}/detail`).then(x => { if (active) setEpisode(x); }).catch(() => { if (active) setError("Không thể tải đợt bảo trì."); }); return () => { active = false; }; }, [base]);
  async function send(event: FormEvent<HTMLFormElement>, action: "add" | "task" | "complete", task?: Task) {
    event.preventDefault(); if (!episode || lock.current) return; const form = new FormData(event.currentTarget); const val = (key: string) => String(form.get(key) ?? "").trim();
    if (action === "complete" && !await NotificationService.confirm("Xác nhận đã kiểm tra xe và hoàn tất bảo trì?")) return;
    lock.current = true; setBusy(true); setError("");
    try {
      const path = action === "add" ? `${base}/tasks` : action === "task" ? `/api/admin/fleet/tasks/${task!.id}` : `${base}/complete`;
      const body = action === "add" ? { templateId: null, customTitleVi: val("title") } : action === "task" ? { status: val("status"), note: val("note") || null, skipReason: val("skipReason") || null } : undefined;
      const version = action === "task" ? task!.rowVersion : episode.rowVersion;
      await apiRequest(path, { method: action === "task" ? "PUT" : "POST", headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(action !== "add" ? { "If-Match": `"${version}"` } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
      await load(); await NotificationService.success("Đã lưu.");
    } catch { setError("Không thể lưu. Kiểm tra checklist, điều kiện xe và tải lại nếu dữ liệu đã thay đổi."); }
    finally { lock.current = false; setBusy(false); }
  }
  const open = episode?.status === "Planned" || episode?.status === "InProgress";
  return <div className="space-y-5"><PageHeader title="Bảo trì xe" /><Card><CardContent>{error && <p role="alert" className="text-destructive">{error}</p>}{!episode && !error && <p>Đang tải...</p>}{episode && <div className="space-y-5"><Link href={`/fleet/vehicles/${episode.vehicleId}`} className="text-primary underline">Chi tiết xe</Link><p>{episode.status} · {vietnamTime(episode.scheduledStartUtc)} · {episode.reason}</p>{open && <form className="space-y-3" onSubmit={e => void send(e, "add")}><Input label="Tên việc kiểm tra" name="title" required maxLength={200} /><Button disabled={busy}>Thêm việc kiểm tra</Button></form>}
    <h2 className="font-semibold">Checklist</h2>{episode.tasks.slice((taskPage - 1) * taskPageSize, taskPage * taskPageSize).map(task => <section key={task.id} className="space-y-2 border-b border-border pb-4"><h3 className="font-semibold">{task.title}</h3><p>{task.status} {task.note} {task.skipReason}</p>{open && <form className="space-y-3" onSubmit={e => void send(e, "task", task)}><Select label="Kết quả" name="status"><option value="Completed">Đã hoàn tất</option><option value="Skipped">Bỏ qua có lý do</option></Select><Input label="Ghi chú" name="note" maxLength={2000} /><Input label="Lý do bỏ qua" name="skipReason" maxLength={1000} /><Button disabled={busy}>Lưu kết quả</Button></form>}</section>)}{episode.tasks.length === 0 && <p>Chưa có việc kiểm tra.</p>}<Pagination page={taskPage} pageSize={taskPageSize} hasNext={taskPage * taskPageSize < episode.tasks.length} onPageChange={setTaskPage} onPageSizeChange={size => { setTaskPageSize(size); setTaskPage(1); }} />
    {open && <form className="space-y-3" onSubmit={e => void send(e, "complete")}><label className="flex gap-2 text-sm"><input type="checkbox" required />Tôi xác nhận đã kiểm tra xe và đủ điều kiện hoàn tất bảo trì.</label><Button disabled={busy}>Hoàn tất bảo trì</Button></form>}
  </div>}</CardContent></Card></div>;
}
