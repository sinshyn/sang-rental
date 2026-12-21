"use client";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Pagination } from "@/components/ui/pagination";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function UnavailableFeature({ title, description }: { title: string; description: string }) {
  const settings = title === "Thông tin liên hệ";
  return <div className="space-y-5">
    <PageHeader title={title} description={description} actions={<Button disabled>{settings ? "Lưu thay đổi" : "Thêm mới"}</Button>} />
    <p role="status" className="rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground">Chưa tích hợp nghiệp vụ; các thao tác hiện chưa khả dụng.</p>
    {settings ? <Card><CardHeader><CardTitle>Thông tin liên hệ</CardTitle></CardHeader><CardContent><div className="grid gap-4 sm:grid-cols-2"><Input label="Điện thoại" disabled /><Input label="Email" disabled /><Input label="Địa chỉ" disabled /></div></CardContent></Card> : <>
      <Card><CardContent><div className="flex flex-wrap items-end gap-3"><Input label="Tìm kiếm" disabled /><Button variant="outline" disabled>Tìm kiếm</Button></div></CardContent></Card>
      <Card><CardHeader><CardTitle>Danh sách {title.toLowerCase()}</CardTitle></CardHeader><CardContent><div className="overflow-x-auto"><table className="data-table w-full text-left text-sm"><thead><tr><th>Thông tin</th><th className="text-center">Trạng thái</th><th>Thao tác</th></tr></thead><tbody /></table></div><p className="py-8 text-center text-sm text-muted-foreground">Danh sách sẽ hiển thị khi được kết nối.</p><Pagination page={1} pageSize={15} hasNext={false} onPageChange={() => {}} onPageSizeChange={() => {}} disabled /></CardContent></Card>
    </>}
  </div>;
}
