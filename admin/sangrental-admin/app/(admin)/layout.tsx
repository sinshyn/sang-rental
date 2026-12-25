import { redirect } from "next/navigation";
import { getAdminSession } from "@/services/admin-session";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { Sidebar } from "@/components/layout/sidebar";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getAdminSession();
  if (!session) redirect("/account/login");
  if (session === "forbidden") redirect("/account/access-denied");
  return (
    <div className="fixed inset-0 flex overflow-hidden">
      <Sidebar isAdmin={session.roles.includes("Admin")} permissions={session.permissions} />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <Header />
        <main className="min-h-0 flex-1 overflow-y-auto p-4 lg:p-6">
          {children}
          <Footer />
        </main>
      </div>
    </div>
  );
}
