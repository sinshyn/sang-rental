"use client";
import { useEffect, useState } from "react";

export function useSiteChangeRevision() {
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const changed = () => setRevision(value => value + 1);
    window.addEventListener("sangrental:site-changed", changed);
    return () => window.removeEventListener("sangrental:site-changed", changed);
  }, []);
  return revision;
}
