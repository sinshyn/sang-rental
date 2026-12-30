import type { NavGroup } from "@/types";
import { AccountIcon, ArticleIcon, CustomerAlbumIcon, CustomerIcon, CustomerReviewIcon, EmployeeIcon, OfferImageIcon } from "./navigation-icons";
import { Award, Bike, CarFront, ClipboardList, KeyRound, LayoutDashboard, MapPin, MessageSquareText, Settings, TicketPercent, Warehouse } from "lucide-react";

export const navigation: NavGroup[] = [
  { label: "Quản trị", items: [{ title: "Tổng quan", href: "/dashboard", icon: LayoutDashboard }] },
  { label: "Điều hành cho thuê", items: [
    { title: "Đơn đặt xe", href: "/orders", icon: ClipboardList },
    { title: "Xe đang cho thuê", href: "/rentals", icon: KeyRound },
    { title: "Định vị xe", href: "/vehicle-tracking", icon: MapPin },
    { title: "Giao dịch cần đối soát", href: "/payment-reconciliations", icon: ClipboardList },
    { title: "Yêu cầu liên hệ", href: "/inquiries", icon: MessageSquareText },
  ] },
  { label: "Quản lý xe", items: [
    { title: "Kho xe", href: "/fleet", icon: Warehouse },
    { title: "Mẫu xe", href: "/catalog/models", icon: CarFront },
    { title: "Hãng xe", href: "/catalog/brands", icon: Award },
    { title: "Loại xe", href: "/catalog/categories", icon: Bike },
  ] },
  { label: "Giá và ưu đãi", items: [{ title: "Voucher", href: "/vouchers", icon: TicketPercent }] },
  { label: "Nội dung website", items: [
    { title: "Banner ưu đãi trang chủ", href: "/offer-images", icon: OfferImageIcon },
    { title: "Tin tức, bài viết", href: "/articles", icon: ArticleIcon },
    { title: "Album khách hàng", href: "/customer-album", icon: CustomerAlbumIcon },
    { title: "Đánh giá khách hàng", href: "/customer-reviews", icon: CustomerReviewIcon },
  ] },
  { label: "Hệ thống", items: [
    { title: "Tài khoản", href: "/customers", icon: AccountIcon, children: [
      { title: "Khách hàng", href: "/customers", icon: CustomerIcon },
      { title: "Nhân viên", href: "/employees", icon: EmployeeIcon },
    ] },
    { title: "Nơi nhận / trả xe", href: "/booking-locations", icon: MapPin },
    { title: "Cài đặt hệ thống", href: "/system-settings", icon: Settings },
  ] },
];
