import { ConfirmEmail } from "@/components/customer/confirm-email";
import { notFound } from "next/navigation";

export const metadata = { referrer: "no-referrer" as const, robots: { index: false, follow: false } };
export default function ConfirmEmailPage() {
  if (process.env.CUSTOMER_IDENTITY_UI_ENABLED !== "true") notFound();
  return <main id="main-content"><ConfirmEmail /></main>;
}
