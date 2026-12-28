import { SystemSettingsForm } from "@/components/system-settings";
import { getAdminSession } from "@/services/admin-session";

export const metadata = { title: "Cài đặt hệ thống" };
export default async function Page() { const session = await getAdminSession(); const isAdmin = !!session && session !== "forbidden" && session.roles.includes("Admin"); return <SystemSettingsForm isAdmin={isAdmin} />; }
