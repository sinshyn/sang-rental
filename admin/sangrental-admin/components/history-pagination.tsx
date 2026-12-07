import { Button } from "@/components/ui/button";

export function HistoryPagination({ page, total, onChange }: { page: number; total: number; onChange: (page: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / 10));
  if (pages === 1) return null;
  return <div className="mt-3 flex items-center gap-3"><Button type="button" variant="outline" disabled={page <= 1} onClick={() => onChange(page - 1)}>Trước</Button><span className="text-sm">Trang {page} / {pages}</span><Button type="button" variant="outline" disabled={page >= pages} onClick={() => onChange(page + 1)}>Tiếp</Button></div>;
}
