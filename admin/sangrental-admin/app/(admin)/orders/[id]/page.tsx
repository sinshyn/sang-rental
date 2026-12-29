import { BookingDetail } from "@/components/booking-detail";
import { getAdminSession } from "@/services/admin-session";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getAdminSession();
  return <BookingDetail id={id} isAdmin={!!session && session !== "forbidden" && (session.roles.includes("Admin") || session.permissions.includes("page.orders"))} />;
}
