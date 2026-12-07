import Image from "next/image";
import Link from "next/link";
import { catalogMediaUrl } from "@/lib/catalog/media";
import type { CatalogModelCard } from "@/lib/catalog/types";

export function CatalogCard({ model }: { model: CatalogModelCard }) {
  const imageUrl = catalogMediaUrl(model.primaryImage.imageId, model.primaryImage.fileName);
  return <article className="flex flex-col overflow-hidden rounded-3xl border border-border bg-white shadow-sm">
    <div className="relative aspect-[4/3] bg-muted">
      {imageUrl ? <Image src={imageUrl} alt={model.primaryImage.altText || model.displayName}
        width={model.primaryImage.width} height={model.primaryImage.height} unoptimized
        className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-sm text-muted-foreground">Ảnh đang chờ cấu hình</div>}
      {model.isFeatured ? <span className="absolute left-4 top-4 rounded-full bg-[#EBCB83] px-3 py-1 text-xs font-bold text-[#123C50]">Nổi bật</span> : null}
    </div>
    <div className="flex flex-1 flex-col p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.15em] text-secondary">{model.brand.name} · {model.category.name}</p>
      <h3 className="mt-2 text-xl font-bold text-foreground">{model.displayName}</h3>
      {model.summary ? <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground">{model.summary}</p> : null}
      <div className="mt-auto flex gap-2 pt-5">
        <Link href={`/xe/${encodeURIComponent(model.code)}`} className="flex-1 rounded-xl border border-primary px-3 py-2 text-center text-sm font-semibold text-primary focus-visible:outline-2">Xem chi tiết</Link>
        <button type="button" disabled title="Inquiry và booking đang chờ chốt chính sách vận hành" className="flex-1 cursor-not-allowed rounded-xl bg-muted px-3 py-2 text-sm font-semibold text-muted-foreground">Liên hệ / Đặt ngay</button>
      </div>
    </div>
  </article>;
}

