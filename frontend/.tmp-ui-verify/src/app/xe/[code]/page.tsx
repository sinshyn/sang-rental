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
  if (result.unavailable) return <main id="main-content" className="min-h-[60vh] bg-[#f5faff] px-4 py-20"><div className="mx-auto max-w-4xl rounded-2xl border border-dashed border-[#bec8ce] bg-white p-8 text-center text-[#3f484e]">Chi tiết mẫu xe tạm thời chưa kết nối được.</div></main>;
  if (!result.data) notFound();
  const model = result.data;
  return <main id="main-content" className="min-h-[60vh] bg-[#f5faff] text-[#001e2c]"><div className="mx-auto max-w-7xl px-4 py-10 sm:px-8 lg:px-12 lg:py-14"><nav aria-label="Đường dẫn" className="flex flex-wrap items-center gap-2 text-sm text-[#3f484e]"><Link href="/" className="hover:text-[#087ea4]">Trang chủ</Link><span aria-hidden="true">/</span><Link href="/xe" className="hover:text-[#087ea4]">Danh sách xe</Link><span aria-hidden="true">/</span><span aria-current="page">{model.displayName}</span></nav><div className="mt-8 grid gap-8 lg:grid-cols-[1.15fr_0.85fr]"><section aria-label="Hình ảnh mẫu xe"><div className="grid gap-3 sm:grid-cols-2">{model.images.map((image, index) => { const src = catalogMediaUrl(image.imageId, image.fileName); return <div key={image.imageId} className={`relative aspect-[4/3] overflow-hidden rounded-2xl bg-[#d1ecff] ${index === 0 ? "sm:col-span-2 sm:aspect-[16/9]" : ""}`}>{src ? <Image src={src} alt={image.altText || model.displayName} width={image.width} height={image.height} unoptimized className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-sm text-muted-foreground">Ảnh đang chờ cấu hình</div>}</div>; })}</div></section><section className="rounded-3xl border border-[#bec8ce]/30 bg-white p-6 shadow-sm sm:p-8"><p className="text-xs font-bold uppercase tracking-[0.15em] text-[#087ea4]">{model.brand.name} · {model.category.name}</p><h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">{model.displayName}</h1>{model.summary ? <p className="mt-5 text-base leading-7 text-[#3f484e]">{model.summary}</p> : null}{model.description ? model.description.startsWith("SRHTML1:") ? <div className="rich-description mt-6 leading-7 text-foreground" dangerouslySetInnerHTML={{ __html: model.description.slice(8) }} /> : <div className="mt-6 whitespace-pre-line leading-7 text-foreground">{model.description}</div> : null}<div className="mt-8 rounded-2xl bg-[#e9f5ff] p-5"><p className="font-semibold">Liên hệ / Đặt ngay</p><p className="mt-2 text-sm leading-6 text-[#3f484e]">Chức năng liên hệ và đặt xe đang được hoàn thiện.</p><button type="button" disabled className="mt-4 w-full cursor-not-allowed rounded-xl bg-[#d1ecff] px-4 py-3 font-semibold text-[#3f484e]">Sắp mở</button></div></section></div></div></main>;
}

