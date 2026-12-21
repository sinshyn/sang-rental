"use client";

type PaginationProps = { page: number; pageSize: number; hasNext: boolean; onPageChange: (page: number) => void; onPageSizeChange: (size: number) => void; disabled?: boolean };

export function Pagination({ page, pageSize, hasNext, onPageChange, onPageSizeChange, disabled = false }: PaginationProps) {
  const arrow = "inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-40";
  return <nav aria-label="Phân trang" className="mt-4 flex flex-wrap items-center justify-end gap-1 text-sm">
    <button type="button" aria-label="Trang trước" className={arrow} disabled={disabled || page <= 1} onClick={() => onPageChange(page - 1)}><span aria-hidden="true">‹</span></button>
    <span aria-current="page" aria-label={`Trang ${page}`} className="inline-flex h-8 min-w-8 items-center justify-center rounded-md bg-primary px-2 font-semibold text-primary-foreground">{page}</span>
    <button type="button" aria-label="Trang tiếp theo" className={arrow} disabled={disabled || !hasNext} onClick={() => onPageChange(page + 1)}><span aria-hidden="true">›</span></button>
    <select aria-label="Số phần tử mỗi trang" value={pageSize} disabled={disabled} onChange={event => onPageSizeChange(Number(event.target.value))} className="ml-1 h-8 rounded-md border border-border bg-background px-2 text-foreground focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50">
      {[15, 25, 50, 100].map(size => <option key={size} value={size}>{size} / trang</option>)}
    </select>
  </nav>;
}
