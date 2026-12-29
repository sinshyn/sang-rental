import { notFound } from "next/navigation";
import { BookingForm } from "@/components/catalog/booking-form";
import { getCatalogModel } from "@/lib/catalog/api";
import { catalogMediaUrl } from "@/lib/catalog/media";

export const dynamic = "force-dynamic";

export default async function BookingPage({ params }: { params: Promise<{ code: string }> }) {
  if (process.env.BOOKING_UI_ENABLED !== "true") notFound();
  const { code } = await params;
  const model = await getCatalogModel(code);
  if (!model.data) notFound();
  const primaryImage = model.data.images?.[0];
  return <main id="main-content" className="mx-auto min-h-[60vh] max-w-[1440px] bg-slate-50 px-4 py-7 text-slate-800 sm:px-8 md:py-9 lg:px-12"><div>
    <BookingForm code={model.data.code} modelName={model.data.displayName} modelCategory={model.data.category.name} modelBrand={model.data.brand.name} dailyRate={model.data.dailyRate} imageUrl={primaryImage ? catalogMediaUrl(primaryImage.imageId, primaryImage.fileName) : null} />
  </div></main>;
}
