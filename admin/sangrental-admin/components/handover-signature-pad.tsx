"use client";

import { useRef, useState, type PointerEvent } from "react";

type Props = { label: string; onChange: (signature: string | null) => void; disabled?: boolean };

export function HandoverSignaturePad({ label, onChange, disabled = false }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const changed = useRef(false);
  const [signed, setSigned] = useState(false);

  function point(event: PointerEvent<HTMLCanvasElement>) {
    const element = event.currentTarget;
    const bounds = element.getBoundingClientRect();
    return { x: (event.clientX - bounds.left) * element.width / bounds.width, y: (event.clientY - bounds.top) * element.height / bounds.height };
  }

  function start(event: PointerEvent<HTMLCanvasElement>) {
    if (disabled || event.button !== 0) return;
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
    if (changed.current) onChange(event.currentTarget.toDataURL("image/png"));
  }

  function clear() {
    const element = canvas.current;
    if (!element) return;
    element.getContext("2d")?.clearRect(0, 0, element.width, element.height);
    setSigned(false);
    onChange(null);
  }

  return <div className="space-y-2">
    <div className="flex items-center justify-between gap-3"><span className="text-sm font-semibold">{label}</span><button type="button" onClick={clear} disabled={disabled || !signed} className="text-sm text-primary underline disabled:opacity-50">Ký lại</button></div>
    <canvas ref={canvas} width={800} height={280} aria-label={label} onPointerDown={start} onPointerMove={move} onPointerUp={finish} onPointerCancel={finish} className="block h-36 w-full touch-none rounded-lg border border-slate-300 bg-white" />
    <p className="text-xs text-muted-foreground">Ký bằng ngón tay hoặc bút trên màn hình.</p>
  </div>;
}
