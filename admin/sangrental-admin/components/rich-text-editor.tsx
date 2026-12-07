"use client";

import { useEffect, useRef, useState } from "react";
import "ckeditor5/ckeditor5.css";
import { apiRequest } from "@/services/api-client";

export function RichTextEditor({ name, initialValue = "", owner, onPendingChange }: { name: string; initialValue?: string; owner?: { kind: "model" | "category"; id: string }; onPendingChange?: (pending: boolean) => void }) {
  const element = useRef<HTMLTextAreaElement>(null);
  const [value, setValue] = useState(initialValue);
  const [error, setError] = useState("");
  const ownerKind = owner?.kind;
  const ownerId = owner?.id;
  useEffect(() => {
    let cancelled = false;
    let editor: { destroy(): Promise<unknown> } | undefined;
    const field = element.current;
    if (!field) return;
    void import("ckeditor5").then(async ({ ClassicEditor, Essentials, Paragraph, Bold, Italic, Link, List, Heading, BlockQuote, Image, ImageInsert, ImageUpload, ImageToolbar, ImageTextAlternative, ImageStyle, ImageResize, MediaEmbed, GeneralHtmlSupport }) => {
      if (cancelled) return;
      const instance = await ClassicEditor.create({
        attachTo: field,
        licenseKey: "GPL",
        plugins: [Essentials, Paragraph, Bold, Italic, Link, List, Heading, BlockQuote, Image, ImageInsert, ImageUpload, ImageToolbar, ImageTextAlternative, ImageStyle, ImageResize, MediaEmbed, GeneralHtmlSupport],
        toolbar: ["undo", "redo", "|", "heading", "|", "bold", "italic", "link", "|", "bulletedList", "numberedList", "blockQuote", "|", ...(ownerKind && ownerId ? ["uploadImage"] : []), "insertImageViaUrl", "mediaEmbed"],
        htmlSupport: { allow: [{ name: "video", attributes: ["src", "controls", "preload"] }] },
        image: { toolbar: ["imageTextAlternative", "|", "imageStyle:alignLeft", "imageStyle:alignCenter", "imageStyle:alignRight", "|", "resizeImage"] },
        heading: { options: [{ model: "paragraph", title: "Đoạn văn", class: "ck-heading_paragraph" }, { model: "heading1", view: "h2", title: "Tiêu đề", class: "ck-heading_heading1" }, { model: "heading2", view: "h3", title: "Tiêu đề phụ", class: "ck-heading_heading2" }] },
      });
      editor = instance;
      if (cancelled) { await instance.destroy(); return; }
      if (ownerKind && ownerId) instance.plugins.get("FileRepository").createUploadAdapter = loader => {
        const controller = new AbortController();
        return {
          upload: async () => {
            const file = await loader.file;
            if (!file) throw new Error("Không có ảnh để tải lên.");
            const body = new FormData(); body.set("upload", file);
            const result = await apiRequest<{ url: string }>(`/api/admin/content-media/${ownerKind}/${ownerId}`, { method: "POST", body, signal: controller.signal });
            if (!/^\/media\/content\/[a-f0-9]{32}$/.test(result.url)) throw new Error("Đường dẫn ảnh không hợp lệ.");
            return { default: result.url };
          },
          abort: () => controller.abort(),
        };
      };
      const pending = instance.plugins.get("PendingActions");
      pending.on("change:hasAny", () => onPendingChange?.(pending.hasAny));
      instance.model.document.on("change:data", () => setValue(instance.getData()));
    }).catch(() => { if (!cancelled) setError("Không thể tải trình soạn thảo; bạn vẫn có thể nhập nội dung vào ô bên dưới."); });
    return () => { cancelled = true; if (editor) void editor.destroy(); };
  }, [ownerKind, ownerId, onPendingChange]);
  return <div className="space-y-2"><label className="block text-sm" htmlFor={`editor-${name}`}>Mô tả</label>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <textarea id={`editor-${name}`} ref={element} defaultValue={initialValue} onChange={e => setValue(e.target.value)} className="block min-h-32 w-full rounded-lg border border-input bg-transparent p-2" />
    <input type="hidden" name={name} value={value} />
  </div>;
}
