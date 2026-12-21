import type { NavGroup } from "@/types";
import { Award, Bike, CarFront, ClipboardList, Contact, KeyRound, LayoutDashboard, MessageSquareText, Newspaper, Settings, TicketPercent, UsersRound, Warehouse } from "lucide-react";

export const navigation: NavGroup[] = [
  { label: "Quản trị", items: [{ title: "Tổng quan", href: "/dashboard", icon: LayoutDashboard }] },
  { label: "Quản lý danh mục xe", items: [
    { title: "Loại xe", href: "/catalog/categories", icon: Bike },
    { title: "Hãng xe", href: "/catalog/brands", icon: Award },
    { title: "Mẫu xe", href: "/catalog/models", icon: CarFront },
  ] },
  { label: "Quản lý đội xe", items: [{ title: "Kho xe", href: "/fleet", icon: Warehouse }] },
  { label: "Điều hành cho thuê", items: [
    { title: "Đơn đặt xe", href: "/orders", icon: ClipboardList },
    { title: "Giao dịch cần đối soát", href: "/payment-reconciliations", icon: ClipboardList },
    { title: "Xe đang cho thuê", href: "/rentals", icon: KeyRound },
    { title: "Khách hàng", href: "/customers", icon: UsersRound },
  ] },
  { label: "Nội dung trang web", items: [
    { title: "Yêu cầu liên hệ", href: "/inquiries", icon: MessageSquareText },
    { title: "Tin tức, bài viết", href: "/articles", icon: Newspaper },
    { title: "Thông tin liên hệ", href: "/contact-settings", icon: Contact },
  ] },
  { label: "Giá và ưu đãi", items: [{ title: "Voucher", href: "/vouchers", icon: TicketPercent }] },
  { label: "Hệ thống", items: [{ title: "Cài đặt hệ thống", href: "/system-settings", icon: Settings }] },
];
