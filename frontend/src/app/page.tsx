import Link from "next/link";
import { CatalogCard } from "@/components/catalog/catalog-card";
import { getCatalogFacets, getCatalogModels } from "@/lib/catalog/api";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [facetsResult, modelsResult] = await Promise.all([getCatalogFacets(), getCatalogModels({ page: 1, pageSize: 50, featured: true })]);
  const categories = facetsResult.data?.categories ?? [];
  const featured = [...(modelsResult.data?.items ?? [])];
  let nextPage = modelsResult.data?.hasNext ? 2 : 0;
  while (nextPage > 0) {
    const next = await getCatalogModels({ page: nextPage, pageSize: 50, featured: true });
    if (!next.data) break;
    featured.push(...next.data.items);
    nextPage = next.data.hasNext ? nextPage + 1 : 0;
  }
  return <main id="main-content">
    <section className="overflow-hidden bg-gradient-to-br from-[#e9f5ff] via-[#f5faff] to-[#ddf1ff] px-6 py-16 md:py-24">
      <div className="mx-auto grid max-w-6xl gap-12 md:grid-cols-[1.25fr_1fr] md:items-center">
        <div><p className="mb-6 text-xs font-bold tracking-[0.2em] text-secondary">SANGRENTAL · ĐÀ NẴNG</p>
          <h1 className="max-w-2xl text-4xl leading-tight font-extrabold tracking-tight md:text-6xl">Khám phá Đà Nẵng<br /><span className="text-primary">theo cách của bạn.</span></h1>
          <p className="mt-6 max-w-lg text-lg leading-8 text-muted-foreground">Danh mục xe máy và ô tô được công bố sau khi thông tin và hình ảnh được duyệt.</p>
          <Link href="/xe" className="mt-8 inline-flex min-h-12 items-center rounded-xl bg-primary px-6 py-3 font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-4">Khám phá danh mục <span aria-hidden="true" className="ml-4">↗</span></Link>
        </div>
        <aside className="rounded-3xl border border-white bg-white/85 p-8 shadow-xl shadow-[#006483]/5"><span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-primary">DỮ LIỆU ĐÃ DUYỆT</span>
          <h2 className="mt-6 text-2xl font-bold">Chọn mẫu xe phù hợp</h2><p className="mt-4 leading-7 text-muted-foreground">Giá, lịch xe và quy trình liên hệ/đặt xe sẽ chỉ hiển thị khi các chính sách vận hành và nguồn thanh toán được xác minh.</p>
          <Link href="/xe" className="mt-6 inline-flex w-full justify-center rounded-xl border border-primary px-4 py-3 font-semibold text-primary">Xem mẫu xe</Link>
        </aside>
      </div>
    </section>
    <section id="vehicle-categories" className="mx-auto max-w-6xl scroll-mt-8 px-6 py-16"><p className="text-xs font-bold tracking-[0.2em] text-primary">DANH MỤC ĐÃ CÔNG BỐ</p><h2 className="mt-3 text-3xl font-bold tracking-tight">Lựa chọn phương tiện</h2><p className="mt-4 text-muted-foreground">Chỉ những danh mục có mẫu xe và hình ảnh đạt điều kiện công khai mới xuất hiện.</p>
      {facetsResult.unavailable ? <div className="mt-8 rounded-2xl border border-dashed border-border bg-white p-8 text-center text-muted-foreground">Danh mục đang chờ kết nối API.</div> : categories.length === 0 ? <div className="mt-8 rounded-2xl border border-dashed border-border bg-white p-8 text-center text-muted-foreground">Chưa có danh mục được công bố.</div> : <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{categories.map(category => <Link key={category.code} href={`/xe?family=${category.family}&categoryCode=${encodeURIComponent(category.code)}`} className="rounded-2xl border border-border bg-white p-6 transition hover:-translate-y-1 hover:shadow-md"><span className="text-sm font-semibold text-secondary">{category.family === "Motorcycle" ? "XE MÁY" : "Ô TÔ"}</span><h3 className="mt-5 text-xl font-bold">{category.name}</h3><p className="mt-6 border-t border-border pt-4 text-xs text-muted-foreground">Xem các mẫu xe đã duyệt</p></Link>)}</div>}
    </section>
    {featured.length > 0 ? <section className="mx-auto max-w-6xl px-6 pb-16"><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold tracking-[0.2em] text-primary">MẪU XE</p><h2 className="mt-3 text-3xl font-bold">Một số lựa chọn nổi bật</h2></div><Link href="/xe" className="font-semibold text-primary">Xem tất cả →</Link></div><div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{featured.map(model => <CatalogCard key={model.code} model={model} />)}</div></section> : null}
  </main>;
}
