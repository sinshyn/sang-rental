"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import Image from "next/image";

type Props = { label: string; onChange: (signature: string | null) => void; disabled?: boolean; compact?: boolean };

export function HandoverSignaturePad({ label, onChange, disabled = false, compact = false }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const changed = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [signed, setSigned] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  function point(event: PointerEvent<HTMLCanvasElement>) {
    const element = event.currentTarget;
    const bounds = element.getBoundingClientRect();
    return { x: (event.clientX - bounds.left) * element.width / bounds.width, y: (event.clientY - bounds.top) * element.height / bounds.height };
  }

  function start(event: PointerEvent<HTMLCanvasElement>) {
    if (disabled || event.button !== 0) return;
    if (timer.current) clearTimeout(timer.current);
    const context = event.currentTarget.getContext("2d");
    if (!context) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    drawing.current = true;
    changed.current = false;
    const position = point(event);
    context.beginPath();
    context.moveTo(position.x, position.y);
    context.lineWidth = 3;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.strokeStyle = "#111827";
  }

  function move(event: PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return;
    const context = event.currentTarget.getContext("2d");
    if (!context) return;
    event.preventDefault();
    const position = point(event);
    context.lineTo(position.x, position.y);
    context.stroke();
    changed.current = true;
    setSigned(true);
  }

  function finish(event: PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return;
    drawing.current = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    if (changed.current || (compact && signed)) {
      const image = event.currentTarget.toDataURL("image/png");
      if (compact) {
        onChange(image);
        timer.current = setTimeout(() => setPreview(image), 2000);
      } else onChange(image);
    }
  }

  function clear() {
    const element = canvas.current;
    if (timer.current) clearTimeout(timer.current);
    element?.getContext("2d")?.clearRect(0, 0, element.width, element.height);
    setPreview(null);
    setSigned(false);
    onChange(null);
  }

  if (compact) return <div className="relative h-full w-full">
    {preview ? <Image src={preview} alt={label} width={800} height={280} unoptimized className="h-full w-full object-contain" style={{ maxWidth: "100%" }} /> : <canvas ref={canvas} width={800} height={280} aria-label={label} onPointerDown={start} onPointerMove={move} onPointerUp={finish} onPointerCancel={finish} className="block h-full w-full touch-none rounded border border-slate-300 bg-white" />}
    <button type="button" onClick={clear} disabled={disabled || !signed} className="absolute bottom-1 right-1 rounded bg-white px-1 text-xs text-primary underline disabled:hidden">Ký lại</button>
  </div>;

  return <div className="space-y-2">
    <div className="flex items-center justify-between gap-3"><span className="text-sm font-semibold">{label}</span><button type="button" onClick={clear} disabled={disabled || !signed} className="text-sm text-primary underline disabled:opacity-50">Ký lại</button></div>
    <canvas ref={canvas} width={800} height={280} aria-label={label} onPointerDown={start} onPointerMove={move} onPointerUp={finish} onPointerCancel={finish} className="block h-36 w-full touch-none rounded-lg border border-slate-300 bg-white" />
    <p className="text-xs text-muted-foreground">Ký bằng ngón tay hoặc bút trên màn hình.</p>
  </div>;
}
