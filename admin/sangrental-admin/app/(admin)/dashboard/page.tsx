import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Tổng quan" };

export default function DashboardPage() {
  return <div className="space-y-5">
    <PageHeader title="Tổng quan hôm nay" description="Theo dõi hoạt động cho thuê và các đơn cần xử lý." />
    <p role="status" className="rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground">Các chỉ số vận hành chưa được kết nối nguồn dữ liệu.</p>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{["Xe rảnh", "Đang cho thuê", "Sắp đến hạn trả", "Chờ thanh toán"].map(label => <Card key={label}><CardHeader><CardTitle>{label}</CardTitle></CardHeader><CardContent><p className="text-sm text-muted-foreground">Chưa có dữ liệu</p></CardContent></Card>)}</div>
    <div className="grid gap-5 lg:grid-cols-2">{["Xe cần chú ý", "Đơn mới"].map(title => <Card key={title}><CardHeader><CardTitle>{title}</CardTitle></CardHeader><CardContent><p className="py-8 text-center text-sm text-muted-foreground">Thông tin sẽ hiển thị khi được kết nối.</p></CardContent></Card>)}</div>
  </div>;
}
