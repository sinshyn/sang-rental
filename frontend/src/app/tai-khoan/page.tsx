import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { CustomerAuthForm } from "@/components/customer/customer-auth-form";
import { getSiteSettings } from "@/lib/catalog/api";

export default async function CustomerAccountPage() {
  const host = (await headers()).get("host");
  if (process.env.NODE_ENV === "development" && host === "localhost:3000") {
    redirect("https://localhost:7448/tai-khoan");
  }
  const { data: settings } = await getSiteSettings();
  const logoUrl = settings?.logoUrl?.trim() ?? "";
  const safeLogoUrl = /^\/media\/system-logo\/\d{4}\/\d{2}\/\d{2}\/[a-f0-9]{32}\.(webp|jpg)$/.test(logoUrl) || /^https:\/\//i.test(logoUrl) ? logoUrl : "";
  return <main id="main-content"><CustomerAuthForm identityEnabled={process.env.CUSTOMER_IDENTITY_UI_ENABLED === "true"} googleClientId={process.env.CUSTOMER_GOOGLE_CLIENT_ID ?? ""} logoUrl={safeLogoUrl} /></main>;
}
