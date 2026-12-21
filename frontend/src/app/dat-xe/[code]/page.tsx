import { notFound } from "next/navigation";
import { BookingForm } from "@/components/catalog/booking-form";
import { getCatalogModel } from "@/lib/catalog/api";
import messages from "@/messages/booking.json";

export const dynamic = "force-dynamic";

export default async function BookingPage({ params }: { params: Promise<{ code: string }> }) {
  if (process.env.BOOKING_UI_ENABLED !== "true") notFound();
  const { code } = await params;
  const model = await getCatalogModel(code);
  if (!model.data) notFound();
  return <main id="main-content" className="min-h-[60vh] bg-[#f5faff] px-4 py-12 text-[#123c50]"><div className="mx-auto max-w-3xl">
    <h1 className="mb-6 text-3xl font-bold">{messages.vi.title}: {model.data.displayName}</h1><BookingForm code={model.data.code} />
  </div></main>;
}
