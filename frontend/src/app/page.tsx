import Link from "next/link";
import Image from "next/image";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCar, faMotorcycle, faArrowRight, faCompass } from "@fortawesome/free-solid-svg-icons";
import { CatalogCard } from "@/components/catalog/catalog-card";
import { InquiryForm } from "@/components/catalog/inquiry-form";
import { getArticles, getCatalogFacets, getCatalogModels, getSiteSettings } from "@/lib/catalog/api";
import articleMessages from "@/messages/articles.json";
import siteMessages from "@/messages/site.json";
import { resolveGoogleMap } from "@/lib/catalog/google-map";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [facetsResult, modelsResult, articlesResult, settingsResult] = await Promise.all([getCatalogFacets(), getCatalogModels({ page: 1, pageSize: 50, featured: true }), getArticles(), getSiteSettings()]);
  const settings = settingsResult.data;
  const mapsEmbedKey = process.env.GOOGLE_MAPS_EMBED_KEY;
  const map = settings?.address ? await resolveGoogleMap(settings.address) : null;
  const categories = facetsResult.data?.categories ?? [];
  const featured = [...(modelsResult.data?.items ?? [])];
  let nextPage = modelsResult.data?.hasNext ? 2 : 0;
  while (nextPage > 0) {
    const next = await getCatalogModels({ page: nextPage, pageSize: 50, featured: true });
    if (!next.data) break;
    featured.push(...next.data.items);
    nextPage = next.data.hasNext ? nextPage + 1 : 0;
  }
  return <main id="main-content" className="bg-[#f5faff] text-[#001e2c]">
    <section className="home-hero relative overflow-hidden bg-[#e9f5ff]">
      <div className="home-hero-backdrop absolute inset-0 hidden lg:block" aria-hidden="true" />
      <div className="relative mx-auto grid max-w-7xl gap-8 px-4 pb-10 pt-8 sm:px-8 lg:min-h-[570px] lg:grid-cols-12 lg:items-center lg:px-12 lg:pb-24 lg:pt-16">
        <div className="lg:col-span-7"><span className="inline-flex items-center gap-2 rounded-full bg-white/85 px-3 py-1.5 text-[11px] font-bold tracking-[.12em] text-[#006483] shadow-sm"><span className="h-2 w-2 rounded-full bg-[#16b8b0]" />SANGRENTAL · ĐÀ NẴNG</span>
          <h1 className="mt-5 text-[32px] font-extrabold leading-[1.15] tracking-tight sm:text-5xl lg:text-[56px]">Khám phá Đà Nẵng<br /><span className="text-[#087ea4]">theo cách của bạn</span></h1>
          <p className="mt-4 max-w-xl text-[15px] leading-7 text-[#3f484e] sm:text-lg">Khám phá các dòng xe máy và ô tô cho hành trình của bạn tại Đà Nẵng.</p>
          <div className="home-mobile-photo relative mt-5 h-56 overflow-hidden rounded-xl lg:hidden"><div className="absolute inset-0 bg-gradient-to-t from-[#063448]/80 to-transparent" /><div className="absolute bottom-4 left-4 text-white"><p className="text-lg font-bold">Tự do khám phá miền biển</p><p className="text-sm text-white/90">Đà Nẵng · Sơn Trà · Hội An</p></div></div>
          <div className="mt-6 flex flex-wrap gap-3"><Link href="/xe" className="inline-flex min-h-12 items-center gap-3 rounded-xl bg-[#087ea4] px-6 py-3 text-sm font-bold text-white shadow-lg">Khám phá các dòng xe <FontAwesomeIcon icon={faArrowRight} aria-hidden="true" className="h-4 w-4" /></Link><a href="#featured-fleet" className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-white/90 px-5 py-3 text-sm font-semibold text-[#006483] shadow-sm"><FontAwesomeIcon icon={faCompass} aria-hidden="true" className="h-4 w-4" />Xe nổi bật</a></div>
        </div>
        <aside className="rounded-2xl border border-[#bec8ce]/40 bg-white/95 p-6 shadow-xl lg:col-span-5 lg:p-8"><span className="text-xs font-bold tracking-widest text-[#087ea4]">KHÁM PHÁ HÀNH TRÌNH</span><h2 className="mt-3 text-2xl font-bold">Tìm phương tiện phù hợp</h2><p className="mt-3 text-sm leading-6 text-[#3f484e]">Xem danh mục xe máy và ô tô, tìm hiểu thông tin từng mẫu xe cho chuyến đi của bạn.</p><div className="mt-6 grid grid-cols-2 gap-3"><Link href="/xe?family=Motorcycle" className="flex items-center gap-2 rounded-xl bg-[#e9f5ff] p-4 font-semibold text-[#006483]"><FontAwesomeIcon icon={faMotorcycle} aria-hidden="true" className="h-5 w-5" />Xe máy</Link><Link href="/xe?family=Car" className="flex items-center gap-2 rounded-xl bg-[#e9f5ff] p-4 font-semibold text-[#006483]"><FontAwesomeIcon icon={faCar} aria-hidden="true" className="h-5 w-5" />Ô tô</Link></div><Link href="/xe" className="mt-4 flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#087ea4] px-4 text-sm font-bold text-white">Xem tất cả mẫu xe <FontAwesomeIcon icon={faArrowRight} aria-hidden="true" className="h-4 w-4" /></Link></aside>
      </div>
    </section>
    <section id="fleet-categories" className="mx-auto max-w-7xl px-4 py-12 sm:px-8 lg:px-12 lg:py-16"><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold tracking-[.15em] text-[#087ea4]">LỰA CHỌN CHO HÀNH TRÌNH</p><h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-4xl">Danh mục phương tiện</h2><p className="mt-3 text-sm text-[#3f484e]">Khám phá các dòng xe phù hợp với chuyến đi của bạn.</p></div><Link href="/xe" className="text-sm font-semibold text-[#087ea4]">Xem tất cả <span aria-hidden="true">→</span></Link></div>
      {facetsResult.unavailable ? <div className="mt-8 rounded-2xl border border-dashed border-[#bec8ce] bg-white p-8 text-center text-[#3f484e]">Danh mục đang chờ kết nối API.</div> : categories.length === 0 ? <div className="mt-8 rounded-2xl border border-dashed border-[#bec8ce] bg-white p-8 text-center text-[#3f484e]">Chưa có danh mục được công bố.</div> : <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">{categories.map(category => <Link key={category.code} href={`/xe?family=${category.family}&categoryCode=${encodeURIComponent(category.code)}`} className="group rounded-2xl border border-[#bec8ce]/30 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"><span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#e9f5ff] text-[#087ea4]"><FontAwesomeIcon icon={category.family === "Motorcycle" ? faMotorcycle : faCar} aria-hidden="true" className="h-6 w-6" /></span><h3 className="mt-4 font-bold">{category.name}</h3><span className="mt-2 block text-xs text-[#3f484e]">Xem các mẫu xe →</span></Link>)}</div>}
    </section>
    <section id="featured-fleet" className="bg-[#e9f5ff] py-12 lg:py-16"><div className="mx-auto max-w-7xl px-4 sm:px-8 lg:px-12"><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold tracking-[.15em] text-[#087ea4]">KHÁM PHÁ CÙNG SANGRENTAL</p><h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-4xl">Đội xe nổi bật</h2></div><Link href="/xe" className="text-sm font-semibold text-[#087ea4]">Xem tất cả →</Link></div>{featured.length > 0 ? <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{featured.map(model => <CatalogCard key={model.code} model={model} />)}</div> : <div className="mt-8 rounded-2xl border border-dashed border-[#bec8ce] bg-white p-8 text-center text-[#3f484e]">{modelsResult.unavailable ? "Danh sách xe đang chờ kết nối API." : "Chưa có mẫu xe nổi bật được công bố."}</div>}</div></section>
    {(articlesResult.data?.length ?? 0) > 0 && <section className="mx-auto max-w-7xl px-4 py-12 sm:px-8 lg:px-12"><h2 className="text-2xl font-bold sm:text-4xl">{articleMessages.vi.heading}</h2><div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{articlesResult.data?.map(article => <Link key={article.slug} href={`/bai-viet/${encodeURIComponent(article.slug)}`} className="overflow-hidden rounded-2xl border border-[#bec8ce]/30 bg-white shadow-sm">{article.coverMediaId && <Image src={`/media/content/${article.coverMediaId.replaceAll("-", "")}`} alt="" width={640} height={360} unoptimized className="aspect-video w-full object-cover" />}<div className="p-6"><h3 className="text-lg font-bold">{article.title}</h3>{article.summary && <p className="mt-3 text-sm leading-6 text-[#3f484e]">{article.summary}</p>}<span className="mt-4 block text-sm font-semibold text-[#087ea4]">{articleMessages.vi.readMore} →</span></div></Link>)}</div></section>}
    <InquiryForm categories={categories} hotline={settings?.hotline ?? ""} />
    {settings && (settings.address || settings.hotline || settings.email || settings.openingHours) && <section className="mx-auto max-w-7xl px-4 py-12 sm:px-8 lg:px-12"><h2 className="text-2xl font-bold">{settings.companyName || siteMessages.vi.contact}</h2><div className="mt-4 space-y-2 text-sm">{settings.address && !/^https?:\/\//i.test(settings.address) && <p>{settings.address}</p>}{settings.openingHours && <p>{settings.openingHours}</p>}{settings.hotline && <p><a href={`tel:${settings.hotline}`}>{settings.hotline}</a></p>}{settings.email && <p><a href={`mailto:${settings.email}`}>{settings.email}</a></p>}{map && <p><a className="font-semibold text-[#087ea4]" href={map.link} target="_blank" rel="noopener noreferrer">{siteMessages.vi.viewMap}</a></p>}</div></section>}
    {map?.query && <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-8 lg:px-12"><iframe title={siteMessages.vi.mapTitle} className="h-80 w-full rounded-2xl border-0" loading="lazy" referrerPolicy="strict-origin-when-cross-origin" src={mapsEmbedKey ? `https://www.google.com/maps/embed/v1/place?${new URLSearchParams({ key: mapsEmbedKey, q: map.query })}` : `https://www.google.com/maps?${new URLSearchParams({ q: map.query, z: "16", output: "embed" })}`} /></section>}
  </main>;
}
