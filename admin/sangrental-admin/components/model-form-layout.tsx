import type { ReactNode } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";

export function ModelFormLayout({ title, children }: { title: string; children: ReactNode }) {
  return <div className="space-y-5"><PageHeader title={title} /><Card><CardContent><div className="flex flex-col gap-4">{children}</div></CardContent></Card></div>;
}
