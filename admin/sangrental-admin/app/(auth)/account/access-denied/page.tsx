import { AuthBrand } from "@/components/layout/auth-brand";

export default function AccessDeniedPage() {
  return <div className="w-full max-w-sm space-y-6 text-center"><AuthBrand /><h1 className="text-2xl font-bold">Không có quyền truy cập</h1><p className="text-sm text-muted-foreground">Tài khoản này không có quyền quản trị.</p></div>;
}
