import type { NavGroup } from "@/types";
import { ArticleIcon, CustomerAlbumIcon, CustomerReviewIcon, OfferImageIcon } from "./navigation-icons";
import { Award, Bike, CarFront, ClipboardList, KeyRound, LayoutDashboard, MapPin, MessageSquareText, Settings, TicketPercent, UsersRound, Warehouse } from "lucide-react";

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
    { title: "Tài khoản", href: "/customers", icon: UsersRound, children: [
      { title: "Khách hàng", href: "/customers" },
      { title: "Nhân viên", href: "/employees" },
    ] },
  ] },
  { label: "Nội dung trang web", items: [
    { title: "Yêu cầu liên hệ", href: "/inquiries", icon: MessageSquareText },
    { title: "Ảnh ưu đãi trang chủ", href: "/offer-images", icon: OfferImageIcon },
    { title: "Tin tức, bài viết", href: "/articles", icon: ArticleIcon },
    { title: "Album khách hàng", href: "/customer-album", icon: CustomerAlbumIcon },
    { title: "Đánh giá khách hàng", href: "/customer-reviews", icon: CustomerReviewIcon },
  ] },
  { label: "Giá và ưu đãi", items: [{ title: "Voucher", href: "/vouchers", icon: TicketPercent }] },
  { label: "Hệ thống", items: [{ title: "Cài đặt hệ thống", href: "/system-settings", icon: Settings }, { title: "Cài đặt nơi nhận / trả xe", href: "/booking-locations", icon: MapPin }] },
];
