import { notFound } from "next/navigation";
import { BookingHistory } from "@/components/customer/booking-history";

export const metadata = { robots: { index: false, follow: false } };
export default function BookingHistoryPage() {
  if (process.env.CUSTOMER_IDENTITY_UI_ENABLED !== "true") notFound();
  return <main id="main-content"><BookingHistory /></main>;
}
