"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { CarFront } from "lucide-react";

interface LogoMarkProps {
  className?: string;
  showWordmark?: boolean;
}

export function LogoMark({ className, showWordmark = true }: LogoMarkProps) {
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/site-settings", { cache: "no-store", signal: controller.signal })
      .then(response => response.ok ? response.json() : Promise.reject())
      .then((settings: { logoUrl?: string | null } | null) => setLogoUrl(settings?.logoUrl || null))
      .catch(() => {});
    function updateLogo(event: Event) {
      controller.abort();
      setFailedUrl(null);
      setLogoUrl((event as CustomEvent<string | null>).detail || null);
    }
    window.addEventListener("sangrental:logo-updated", updateLogo);
    return () => { controller.abort(); window.removeEventListener("sangrental:logo-updated", updateLogo); };
  }, []);

  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg", (!logoUrl || logoUrl === failedUrl) && "bg-primary text-primary-foreground")}>
        {logoUrl && logoUrl !== failedUrl ? <Image src={logoUrl} alt="" width={36} height={36} unoptimized className="h-full w-full object-contain" onError={() => setFailedUrl(logoUrl)} /> : <CarFront className="h-5 w-5" aria-hidden="true" />}
      </span>
      {showWordmark && (
        <div className="min-w-0">
          <p className="truncate text-[15px] font-bold leading-none text-foreground">SangRental</p>
          <p className="mt-1 truncate text-2xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            QUẢN TRỊ
          </p>
        </div>
      )}
    </div>
  );
}
