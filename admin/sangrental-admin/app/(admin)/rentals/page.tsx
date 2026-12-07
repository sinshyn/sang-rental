import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export const metadata = { title: "Xe đang cho thuê" };
export default function Page() {
  return <div className="space-y-5">
    <PageHeader title="Xe đang cho thuê" description="Theo dõi xe đang thuê và thời hạn trả xe." actions={<Input disabled aria-label="Tìm biển số hoặc tên khách" placeholder="Tìm biển số hoặc tên khách" />} />
    <p role="status" className="rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground">Chưa tích hợp nghiệp vụ thuê xe; tìm kiếm và thao tác hiện chưa khả dụng.</p>
    <div className="grid gap-4 sm:grid-cols-3">{["Đang thuê", "Sắp đến hạn (trong 2 ngày)", "Trễ hạn"].map(label => <Card key={label}><CardHeader><CardTitle>{label}</CardTitle></CardHeader><CardContent><p className="text-sm text-muted-foreground">Chưa có dữ liệu</p></CardContent></Card>)}</div>
    <div className="flex flex-wrap gap-2" aria-label="Bộ lọc xe thuê">{["Tất cả", "Trễ hạn", "Sắp đến hạn", "Xe máy", "Ô tô"].map(label => <Button key={label} variant="outline" size="sm" disabled>{label}</Button>)}</div>
    <Card><CardHeader><CardTitle>Danh sách xe đang thuê</CardTitle></CardHeader><CardContent><p className="py-8 text-center text-sm text-muted-foreground">Danh sách sẽ hiển thị khi được kết nối.</p><div className="flex flex-wrap gap-2"><Button variant="outline" disabled>Gọi khách</Button><Button variant="outline" disabled>Gia hạn</Button><Button disabled>Nhận xe về</Button></div></CardContent></Card>
  </div>;
}
