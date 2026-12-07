import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = { title: "Đơn đặt xe" };
export default function Page() {
  return <div className="space-y-5">
    <PageHeader title="Đơn đặt xe" description="Quản lý đơn đặt xe và các thao tác xử lý đơn." actions={<Button disabled>Tạo đơn tại quầy</Button>} />
    <p role="status" className="rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground">Chưa tích hợp nghiệp vụ đặt xe; bộ lọc và thao tác hiện chưa khả dụng.</p>
    <div className="flex flex-wrap gap-2" aria-label="Trạng thái đơn">{["Tất cả", "Chờ thanh toán", "Sắp nhận xe", "Đang thuê", "Hoàn tất", "Đã hủy"].map(label => <Button key={label} variant="outline" size="sm" disabled>{label}</Button>)}</div>
    <div className="grid gap-5 lg:grid-cols-2">
      <Card><CardHeader><CardTitle>Danh sách đơn</CardTitle></CardHeader><CardContent><p className="py-8 text-center text-sm text-muted-foreground">Danh sách sẽ hiển thị khi được kết nối.</p></CardContent></Card>
      <Card><CardHeader><CardTitle>Chi tiết đơn</CardTitle></CardHeader><CardContent><p className="py-8 text-center text-sm text-muted-foreground">Chưa có đơn được chọn.</p><div className="flex flex-wrap gap-2"><Button disabled>Giao xe cho khách</Button><Button variant="outline" disabled>Đổi xe khác</Button><Button variant="outline" disabled>Hủy đơn</Button></div></CardContent></Card>
    </div>
  </div>;
}
