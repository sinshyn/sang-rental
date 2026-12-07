import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getCatalogModel } from "@/lib/catalog/api";
import { catalogMediaUrl } from "@/lib/catalog/media";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const { code } = await params;
  const result = await getCatalogModel(code);
  if (!result.data) return { robots: { index: false, follow: false } };
  return {
    title: `${result.data.displayName} | SangRental`,
    description: result.data.seoDescription ?? result.data.summary ?? "Thông tin mẫu xe đã được SangRental xác minh.",
    robots: { index: true, follow: true },
  };
}

export default async function ModelDetailPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const result = await getCatalogModel(code);
  if (result.unavailable) return <main id="main-content" className="mx-auto max-w-4xl px-6 py-20"><div className="rounded-2xl border border-dashed border-border bg-white p-8 text-center text-muted-foreground">Chi tiết mẫu xe tạm thời chưa kết nối được.</div></main>;
  if (!result.data) notFound();
  const model = result.data;
  return <main id="main-content" className="mx-auto max-w-6xl px-6 py-12"><Link href="/xe" className="text-sm font-semibold text-primary">← Quay lại danh sách</Link><div className="mt-8 grid gap-10 lg:grid-cols-[1.15fr_0.85fr]"><section><div className="grid gap-4 sm:grid-cols-2">{model.images.map(image => { const src = catalogMediaUrl(image.imageId, image.fileName); return <div key={image.imageId} className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-muted">{src ? <Image src={src} alt={image.altText || model.displayName} width={image.width} height={image.height} unoptimized className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-sm text-muted-foreground">Ảnh đang chờ cấu hình</div>}</div>; })}</div></section><section><p className="text-xs font-bold uppercase tracking-[0.2em] text-secondary">{model.brand.name} · {model.category.name}</p><h1 className="mt-3 text-4xl font-extrabold tracking-tight">{model.displayName}</h1>{model.summary ? <p className="mt-5 text-lg leading-8 text-muted-foreground">{model.summary}</p> : null}{model.description ? model.description.startsWith("SRHTML1:") ? <div className="rich-description mt-6 leading-7 text-foreground" dangerouslySetInnerHTML={{ __html: model.description.slice(8) }} /> : <div className="mt-6 whitespace-pre-line leading-7 text-foreground">{model.description}</div> : null}<div className="mt-8 rounded-2xl border border-border bg-white p-5"><p className="font-semibold">Liên hệ / Đặt ngay</p><p className="mt-2 text-sm leading-6 text-muted-foreground">Hai luồng này sẽ mở khi inquiry, giá, giữ chỗ và xác minh thanh toán được triển khai theo chính sách đã duyệt.</p><button type="button" disabled className="mt-4 w-full cursor-not-allowed rounded-xl bg-muted px-4 py-3 font-semibold text-muted-foreground">Sắp mở</button></div></section></div></main>;
}

