"use client";

import { useState } from "react";
import Image from "next/image";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCar, faWater } from "@fortawesome/free-solid-svg-icons";

export function BrandMark({ logoUrl, fallback = "car" }: { logoUrl: string; fallback?: "car" | "water" | "letter" }) {
  const [failedUrl, setFailedUrl] = useState("");
  if (logoUrl && failedUrl !== logoUrl) {
    return <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white sm:h-14 sm:w-14"><Image src={logoUrl} alt="" width={56} height={56} unoptimized className="h-full w-full object-contain" onError={() => setFailedUrl(logoUrl)} /></span>;
  }
  return <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#005267] text-white">{fallback === "letter" ? "S" : <FontAwesomeIcon icon={fallback === "water" ? faWater : faCar} aria-hidden="true" />}</span>;
}
