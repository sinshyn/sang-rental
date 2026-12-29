import { BookingList } from "@/components/booking-list";
import { getAdminSession } from "@/services/admin-session";

export const metadata = { title: "Đơn đặt xe" };
export default async function Page() { const session = await getAdminSession(); return <BookingList isAdmin={!!session && session !== "forbidden" && (session.roles.includes("Admin") || session.permissions.includes("page.orders"))} />; }
