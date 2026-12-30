"use client";

import { useState, type FormEvent } from "react";
import { AuthBrand } from "@/components/layout/auth-brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiRequest, ApiError } from "@/services/api-client";

export default function LoginPage() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setPending(true); setError("");
    try {
      await apiRequest<void>("/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username: String(data.get("username") ?? "").trim(), password: data.get("password") }) });
      // A full navigation discards any anonymous router state and sends the new
      // session cookie through the server-side authorization checks.
      window.location.replace("/dashboard");
    } catch (err) {
      setError(err instanceof ApiError && err.status === 401 ? "Không thể đăng nhập. Vui lòng kiểm tra tên đăng nhập, mật khẩu hoặc liên hệ quản trị viên." : "Không thể đăng nhập. Vui lòng thử lại.");
    } finally { setPending(false); }
  }
  return <div className="w-full max-w-sm space-y-6"><AuthBrand className="mx-auto" /><div className="text-center"><h1 className="text-2xl font-bold">Đăng nhập</h1><p className="mt-1 text-sm text-muted-foreground">Quản trị SangRental</p></div><form onSubmit={submit} className="space-y-4"><Input label="Tên đăng nhập" name="username" autoComplete="username" onBlur={event => { event.currentTarget.value = event.currentTarget.value.trim(); }} required maxLength={256} /><Input label="Mật khẩu" name="password" type="password" autoComplete="current-password" required maxLength={256} />{error && <p role="alert" className="text-sm text-destructive">{error}</p>}<Button type="submit" className="w-full" isLoading={pending}>Đăng nhập</Button></form></div>;
}
