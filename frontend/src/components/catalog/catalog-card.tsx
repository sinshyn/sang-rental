import Image from "next/image";
import Link from "next/link";
import { catalogMediaUrl } from "@/lib/catalog/media";
import { formatVnd } from "@/lib/catalog/money";
import { InquiryLink } from "@/components/catalog/inquiry-link";
import pricingMessages from "@/messages/pricing.json";
import type { CatalogModelCard } from "@/lib/catalog/types";

export function CatalogCard({ model, compact = false }: { model: CatalogModelCard; compact?: boolean }) {
  const imageUrl = catalogMediaUrl(model.primaryImage.imageId, model.primaryImage.fileName);
  return <article className="flex min-w-0 flex-col overflow-hidden rounded-3xl border border-border bg-white shadow-sm">
    <div className={`relative ${compact ? "h-48 sm:h-auto sm:aspect-[4/3]" : "aspect-[4/3]"} w-full shrink-0 overflow-hidden bg-muted`}>
      {imageUrl ? <Image src={imageUrl} alt={model.primaryImage.altText || model.displayName}
        width={model.primaryImage.width} height={model.primaryImage.height} unoptimized
        className="absolute inset-0 h-full w-full object-cover" /> : <div className="absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">Ảnh đang chờ cấu hình</div>}
      {model.isFeatured ? <span className="absolute left-4 top-4 rounded-full bg-[#EBCB83] px-3 py-1 text-xs font-bold text-[#123C50]">Nổi bật</span> : null}
    </div>
    <div className={`flex flex-1 flex-col ${compact ? "p-4 sm:p-5" : "p-5"}`}>
      <p className="text-xs font-semibold uppercase tracking-[0.15em] text-secondary">{model.brand.name} · {model.category.name}</p>
      <h3 className="mt-2 break-words text-xl font-bold text-foreground"><Link href={`/xe/${encodeURIComponent(model.code)}`} className="focus-visible:outline-2">{model.displayName}</Link></h3>
      {model.summary ? <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground">{model.summary}</p> : null}
      <p className="mt-auto pt-3 font-bold text-[#087ea4]">{model.dailyRate ? <><span className="text-lg text-[#c62828]">{formatVnd(model.dailyRate)}</span> <span className="text-sm font-normal text-muted-foreground">{pricingMessages.vi.perDay}</span></> : pricingMessages.vi.contact}</p>
      <div className={`gap-2 pt-3 ${compact ? "grid grid-cols-2" : "flex"}`}>
        <InquiryLink categoryCode={model.category.code} modelName={model.displayName} />
        {process.env.BOOKING_UI_ENABLED === "true" ? <Link href={`/dat-xe/${encodeURIComponent(model.code)}`} className="flex min-h-11 min-w-0 flex-1 items-center justify-center rounded-xl bg-[#087ea4] px-3 py-2 text-center text-sm font-semibold text-white">Đặt ngay</Link> : <button type="button" disabled title="Chức năng đặt xe đang được hoàn thiện" className="min-h-11 min-w-0 flex-1 cursor-not-allowed rounded-xl bg-[#087ea4] px-3 py-2 text-sm font-semibold text-white">Đặt ngay</button>}
      </div>
    </div>
  </article>;
}

