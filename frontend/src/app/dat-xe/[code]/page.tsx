import { notFound } from "next/navigation";
import { BookingForm } from "@/components/catalog/booking-form";
import { getCatalogModel } from "@/lib/catalog/api";
import { catalogMediaUrl } from "@/lib/catalog/media";
import messages from "@/messages/booking.json";

export const dynamic = "force-dynamic";

export default async function BookingPage({ params }: { params: Promise<{ code: string }> }) {
  if (process.env.BOOKING_UI_ENABLED !== "true") notFound();
  const { code } = await params;
  const model = await getCatalogModel(code);
  if (!model.data) notFound();
  const primaryImage = model.data.images?.[0];
  return <main id="main-content" className="mx-auto min-h-[60vh] max-w-[1440px] bg-slate-50 px-4 py-7 text-slate-800 sm:px-8 md:py-9 lg:px-12"><div>
    <div className="mb-6"><h1 className="text-2xl font-bold tracking-tight text-slate-900">{messages.vi.pageTitle}</h1><p className="mt-1 text-sm text-slate-500">{messages.vi.pageDescription}</p></div>
    <BookingForm code={model.data.code} modelName={model.data.displayName} modelCategory={model.data.category.name} modelBrand={model.data.brand.name} dailyRate={model.data.dailyRate} imageUrl={primaryImage ? catalogMediaUrl(primaryImage.imageId, primaryImage.fileName) : null} />
  </div></main>;
}
