"use client";

import { useState } from "react";
import Image from "next/image";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCarSide } from "@fortawesome/free-solid-svg-icons";

export function VehicleThumbnail({ item }: { item: { modelId?: string; modelImageId?: string | null; modelName: string } }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const url = item.modelId && item.modelImageId ? `/api/admin/catalog/models/${encodeURIComponent(item.modelId)}/images/${encodeURIComponent(item.modelImageId)}/content` : null;
  return <span className="relative flex h-14 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-100">{url && url !== failedUrl ? <Image src={url} alt={`Ảnh ${item.modelName}`} fill unoptimized sizes="64px" className="object-cover" onError={() => setFailedUrl(url)} /> : <FontAwesomeIcon icon={faCarSide} aria-label="Chưa có ảnh xe" className="text-lg text-slate-400" />}</span>;
}
