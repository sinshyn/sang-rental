import { notFound } from "next/navigation";
import { ResetPasswordForm } from "@/components/customer/reset-password-form";

export const metadata = { referrer: "no-referrer" as const, robots: { index: false, follow: false } };
export default function ResetPasswordPage() {
  if (process.env.CUSTOMER_IDENTITY_UI_ENABLED !== "true") notFound();
  return <main id="main-content"><ResetPasswordForm /></main>;
}
