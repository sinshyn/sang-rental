import { notFound } from "next/navigation";
import { CustomerBookingDetail } from "@/components/customer/customer-booking-detail";

export const metadata = { robots: { index: false, follow: false } };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  if (process.env.CUSTOMER_IDENTITY_UI_ENABLED !== "true") notFound();
  const { id } = await params;
  return <main id="main-content"><CustomerBookingDetail id={id} /></main>;
}
