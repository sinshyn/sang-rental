"use client";

import { useEffect, useId, useRef, useState, type ChangeEvent, type ReactNode } from "react";

type Kind = "thumbnail" | "gallery";
type Preview = { file: File; url: string };

export function ModelImagePicker({ required = false, disabled = false, onChange, thumbnailContent, galleryContent, accept = "image/jpeg,image/png,image/webp,image/gif,image/bmp" }: { accept?: string; required?: boolean; disabled?: boolean; onChange?: () => void; thumbnailContent?: ReactNode; galleryContent?: ReactNode }) {
  const id = useId();
  const inputs = useRef<Record<Kind, HTMLInputElement | null>>({ thumbnail: null, gallery: null });
  const items = useRef<Record<Kind, Preview[]>>({ thumbnail: [], gallery: [] });
  const [previews, setPreviews] = useState<Record<Kind, Preview[]>>({ thumbnail: [], gallery: [] });
  const [selected, setSelected] = useState<string | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => () => { Object.values(items.current).flat().forEach(item => URL.revokeObjectURL(item.url)); }, []);
  useEffect(() => { if (selected && dialog.current && !dialog.current.open) dialog.current.showModal(); else if (!selected && dialog.current?.open) dialog.current.close(); }, [selected]);

  function sync(kind: Kind, next: Preview[]) {
    const input = inputs.current[kind];
    if (!input) return;
    const transfer = new DataTransfer();
    next.forEach(item => transfer.items.add(item.file));
    input.files = transfer.files;
    items.current = { ...items.current, [kind]: next };
    setPreviews(items.current);
    onChange?.();
  }
  function update(event: ChangeEvent<HTMLInputElement>, kind: Kind) {
    const chosen = Array.from(event.currentTarget.files ?? []);
    if (!chosen.length) return;
    if (kind === "thumbnail") items.current.thumbnail.forEach(item => URL.revokeObjectURL(item.url));
    const added = chosen.map(file => ({ file, url: URL.createObjectURL(file) }));
    sync(kind, kind === "gallery" ? [...items.current.gallery, ...added] : added);
  }
  function remove(kind: Kind, index: number) {
    setSelected(null);
    const next = [...items.current[kind]];
    const [removed] = next.splice(index, 1);
    if (removed) URL.revokeObjectURL(removed.url);
    sync(kind, next);
  }
  function field(kind: Kind, label: string) {
    const inputId = `${id}-${kind}`;
    const showAdd = kind === "gallery" || previews.thumbnail.length === 0;
    return <div><p className="text-sm">{label}</p><div className="mt-2 flex flex-wrap gap-2" aria-label={`Xem trước ${label.toLowerCase()}`}>
      {kind === "thumbnail" ? thumbnailContent : galleryContent}
      {previews[kind].map((item, index) => <div key={item.url} className="group relative h-20 w-20">
        <button type="button" className="rounded border border-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary" onClick={() => setSelected(item.url)} aria-label={`Xem lớn ${label.toLowerCase()} ${index + 1}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={item.url} alt="" className="h-20 w-20 rounded object-cover" />
        </button>
        <button type="button" disabled={disabled} onClick={() => remove(kind, index)} aria-label={`Xóa ${label.toLowerCase()} ${index + 1}`} title="Xóa ảnh" className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded bg-black/75 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100 disabled:opacity-50 [@media(hover:none)]:opacity-100"><svg aria-hidden="true" viewBox="0 0 448 512" width="13" height="15" fill="currentColor"><path d="M135.2 17.7 128 32H32C14.3 32 0 46.3 0 64s14.3 32 32 32h384c17.7 0 32-14.3 32-32s-14.3-32-32-32h-96l-7.2-14.3C307.4 6.8 296.3 0 284.2 0H163.8c-12.1 0-23.2 6.8-28.6 17.7zM32 128l21.2 339c1.6 25.3 22.6 45 47.9 45h245.8c25.3 0 46.3-19.7 47.9-45L416 128H32zm128 80v224c0 8.8-7.2 16-16 16s-16-7.2-16-16V208c0-8.8 7.2-16 16-16s16 7.2 16 16zm64-16c8.8 0 16 7.2 16 16v224c0 8.8-7.2 16-16 16s-16-7.2-16-16V208c0-8.8 7.2-16 16-16zm96 16v224c0 8.8-7.2 16-16 16s-16-7.2-16-16V208c0-8.8 7.2-16 16-16s16 7.2 16 16z" /></svg></button>
      </div>)}
      {showAdd && <label htmlFor={inputId} className={`flex h-20 w-20 cursor-pointer items-center justify-center rounded border border-dashed border-border bg-muted text-2xl text-muted-foreground ${disabled ? "pointer-events-none opacity-50" : ""}`} aria-label={`Thêm ${label.toLowerCase()}`}>+</label>}
      <input ref={element => { inputs.current[kind] = element; }} id={inputId} name={kind} type="file" accept={accept} required={kind === "thumbnail" && required} disabled={disabled} multiple={kind === "gallery"} className="sr-only focus:not-sr-only" onChange={event => update(event, kind)} />
    </div></div>;
  }
  return <>{field("thumbnail", "Ảnh đại diện")}{field("gallery", "Ảnh bổ sung")}
    <dialog ref={dialog} onClose={() => setSelected(null)} onClick={event => { const bounds = event.currentTarget.getBoundingClientRect(); if (event.target === event.currentTarget && (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom)) setSelected(null); }} aria-label="Xem ảnh lớn" className="m-auto max-h-[90vh] max-w-[90vw] rounded-lg bg-background p-4 text-foreground shadow-xl backdrop:bg-black/70">
      <div className="flex justify-end"><button type="button" aria-label="Đóng ảnh" className="mb-2 rounded p-2" onClick={() => setSelected(null)}>✕</button></div>
      {selected && <>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={selected} alt="Ảnh đang xem trước" className="max-h-[75vh] max-w-full object-contain" />
      </>}
    </dialog>
  </>;
}
