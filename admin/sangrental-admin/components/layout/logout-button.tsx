"use client";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { apiRequest } from "@/services/api-client";
import { NotificationService } from "@/services/notification-service";

export function LogoutButton() {
  const router = useRouter();
  async function logout() {
    try { await apiRequest<void>("/auth/logout", { method: "POST" }); router.replace("/account/login"); router.refresh(); }
    catch { await NotificationService.error("Không thể đăng xuất. Vui lòng thử lại."); }
  }
  return <button type="button" onClick={logout} className="flex h-9 items-center gap-2 rounded-lg border border-border/80 bg-background px-3 text-sm text-muted-foreground hover:text-foreground"><LogOut className="h-4 w-4" aria-hidden="true" />Đăng xuất</button>;
}
