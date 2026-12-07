import type { NavGroup } from "@/types";
import { LayoutDashboard, CarFront, Tags, Truck } from "lucide-react";

export const navigation: NavGroup[] = [
  { label: "Quản trị", items: [{ title: "Tổng quan", href: "/dashboard", icon: LayoutDashboard }] },
  { label: "Quản lý danh mục xe", items: [
    { title: "Loại xe", href: "/catalog/categories", icon: CarFront },
    { title: "Hãng xe", href: "/catalog/brands", icon: Tags },
    { title: "Mẫu xe", href: "/catalog/models", icon: CarFront },
  ] },
  { label: "Quản lý đội xe", items: [{ title: "Kho xe", href: "/fleet", icon: Truck }] },
  { label: "Điều hành cho thuê", items: [
    { title: "Đơn đặt xe", href: "/orders", icon: CarFront },
    { title: "Xe đang cho thuê", href: "/rentals", icon: Truck },
    { title: "Khách hàng", href: "/customers", icon: Tags },
  ] },
  { label: "Nội dung trang web", items: [
    { title: "Yêu cầu liên hệ", href: "/inquiries", icon: Tags },
    { title: "Tin tức, bài viết", href: "/articles", icon: Tags },
    { title: "Thông tin liên hệ", href: "/contact-settings", icon: Tags },
  ] },
  { label: "Giá và ưu đãi", items: [{ title: "Voucher", href: "/vouchers", icon: Tags }] },
];
