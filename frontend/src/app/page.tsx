import Link from "next/link";
import "@/components/home/home-mobile.css";
import Image from "next/image";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCar, faMotorcycle } from "@fortawesome/free-solid-svg-icons";
import { HomeFleet } from "@/components/home/home-fleet";
import { InquiryForm } from "@/components/catalog/inquiry-form";
import { getArticles, getCatalogFacets, getCatalogModels, getSiteSettings, getCustomerAlbum, getCustomerReviews } from "@/lib/catalog/api";
import { CustomerAlbum } from "@/components/home/customer-album";
import { CustomerReviews } from "@/components/home/customer-reviews";
import { HomeHero } from "@/components/home/home-hero";
import { HomeOffers } from "@/components/home/home-offers";
import { HomeContact } from "@/components/home/home-contact";
import { FloatingContact } from "@/components/home/floating-contact";
import articleMessages from "@/messages/articles.json";
import { resolveGoogleMap } from "@/lib/catalog/google-map";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [facetsResult, modelsResult, quickModelsResult, articlesResult, settingsResult, albumResult, reviewsResult] = await Promise.all([getCatalogFacets(), getCatalogModels({ page: 1, pageSize: 50, featured: true }), getCatalogModels({ page: 1, pageSize: 50 }), getArticles(), getSiteSettings(), getCustomerAlbum(), getCustomerReviews()]);
  const settings = settingsResult.data;
  const mapsEmbedKey = process.env.GOOGLE_MAPS_EMBED_KEY;
  const mapAddress = settings?.address || settings?.displayAddress;
  const map = mapAddress ? await resolveGoogleMap(mapAddress) : null;
  const categories = facetsResult.data?.categories ?? [];
  const featured = [...(modelsResult.data?.items ?? [])];
  let nextPage = modelsResult.data?.hasNext ? 2 : 0;
  while (nextPage > 0) {
    const next = await getCatalogModels({ page: nextPage, pageSize: 50, featured: true });
    if (!next.data) break;
    featured.push(...next.data.items);
    nextPage = next.data.hasNext ? nextPage + 1 : 0;
  }
  return <main id="main-content" className="home-page bg-[#f5faff] text-[#001e2c]">
    <HomeHero models={quickModelsResult.data?.items ?? []} />
    <HomeOffers />
    <section id="fleet-categories" className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:py-16"><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold tracking-[.15em] text-[#087ea4]">LỰA CHỌN CHO HÀNH TRÌNH</p><h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-4xl">Danh mục phương tiện</h2><p className="mt-3 text-sm text-[#3f484e]">Khám phá các dòng xe phù hợp với chuyến đi của bạn.</p></div><Link href="/xe" className="text-sm font-semibold text-[#087ea4]">Xem tất cả <span aria-hidden="true">→</span></Link></div>
      {facetsResult.unavailable ? <div className="mt-8 rounded-2xl border border-dashed border-[#bec8ce] bg-white p-8 text-center text-[#3f484e]">Danh mục đang chờ kết nối API.</div> : categories.length === 0 ? <div className="mt-8 rounded-2xl border border-dashed border-[#bec8ce] bg-white p-8 text-center text-[#3f484e]">Chưa có danh mục được công bố.</div> : <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-5">{categories.map(category => <Link key={category.code} href={`/xe?family=${category.family}&categoryCode=${encodeURIComponent(category.code)}`} className="group min-w-0 rounded-2xl border border-[#bec8ce]/30 bg-white p-3 sm:p-4 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e9f5ff] text-[#087ea4]"><FontAwesomeIcon icon={category.family === "Motorcycle" ? faMotorcycle : faCar} aria-hidden="true" className="h-6 w-6" /></span><h3 className="mt-3 font-bold">{category.name}</h3><span className="mt-2 block text-xs text-[#3f484e]">Xem các mẫu xe →</span></Link>)}</div>}
    </section>
    <HomeFleet models={featured} unavailable={modelsResult.unavailable} />
    {(articlesResult.data?.length ?? 0) > 0 && <section className="mx-auto max-w-7xl px-4 py-12 sm:px-8 lg:px-12"><h2 className="text-2xl font-bold sm:text-4xl">{articleMessages.vi.heading}</h2><div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{articlesResult.data?.map(article => <Link key={article.slug} href={`/bai-viet/${encodeURIComponent(article.slug)}`} className="overflow-hidden rounded-2xl border border-[#bec8ce]/30 bg-white shadow-sm">{article.coverMediaId && <Image src={`/media/content/${article.coverMediaId.replaceAll("-", "")}`} alt="" width={640} height={360} unoptimized className="aspect-video w-full object-cover" />}<div className="p-6"><h3 className="text-lg font-bold">{article.title}</h3>{article.summary && <p className="mt-3 text-sm leading-6 text-[#3f484e]">{article.summary}</p>}<span className="mt-4 block text-sm font-semibold text-[#087ea4]">{articleMessages.vi.readMore} →</span></div></Link>)}</div></section>}
    <CustomerReviews reviews={reviewsResult.data ?? []} unavailable={reviewsResult.unavailable} />
    <CustomerAlbum photos={albumResult.data ?? []} unavailable={albumResult.unavailable} />
    <InquiryForm categories={categories} hotline={settings?.hotline ?? ""} />
    <HomeContact settings={settings} mapQuery={map?.query ?? undefined} mapsEmbedKey={mapsEmbedKey} />
    <FloatingContact hotline={settings?.hotline ?? ""} zaloUrl={settings?.zaloUrl ?? ""} />
  </main>;
}
