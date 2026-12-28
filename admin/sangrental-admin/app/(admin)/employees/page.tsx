import { EmployeeAccounts } from "@/components/employee-accounts";
import { getAdminSession } from "@/services/admin-session";

export const metadata = { title: "Nhân viên" };
export default async function Page() {
  const session = await getAdminSession();
  return <EmployeeAccounts isAdmin={!!session && session !== "forbidden" && session.roles.includes("Admin")} />;
}
