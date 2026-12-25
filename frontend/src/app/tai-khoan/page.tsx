import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { CustomerAuthForm } from "@/components/customer/customer-auth-form";

export default async function CustomerAccountPage() {
  const host = (await headers()).get("host");
  if (process.env.NODE_ENV === "development" && host === "localhost:3000") {
    redirect("https://localhost:7448/tai-khoan");
  }
  return <main id="main-content"><CustomerAuthForm identityEnabled={process.env.CUSTOMER_IDENTITY_UI_ENABLED === "true"} googleClientId={process.env.CUSTOMER_GOOGLE_CLIENT_ID ?? ""} /></main>;
}
