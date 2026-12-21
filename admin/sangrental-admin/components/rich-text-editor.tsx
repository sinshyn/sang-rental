"use client";

import { useEffect, useRef, useState } from "react";
import "ckeditor5/ckeditor5.css";
import { apiRequest } from "@/services/api-client";
import type { ClassicEditor } from "ckeditor5";

const videoUploadIcon = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path fill="currentColor" d="M2 3.5A1.5 1.5 0 0 1 3.5 2h9A1.5 1.5 0 0 1 14 3.5v1.2l3.1-1.8a.6.6 0 0 1 .9.52v8.16a.6.6 0 0 1-.9.52L14 10.3v1.2a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 2 11.5zm1.5 0v8h9v-8zm10.5 3v2l2.5 1.45V5.05z"/><path fill="currentColor" d="M9.47 13.47a.75.75 0 0 1 1.06 0l2.25 2.25a.75.75 0 1 1-1.06 1.06l-.97-.97v2.44a.75.75 0 0 1-1.5 0v-2.44l-.97.97a.75.75 0 1 1-1.06-1.06z"/></svg>';

export function RichTextEditor({ name, form, initialValue = "", owner, onPendingChange, label = "Mô tả" }: { name: string; form?: string; initialValue?: string; owner?: { kind: "model" | "category" | "article"; id: string }; onPendingChange?: (pending: boolean) => void; label?: string }) {
  const element = useRef<HTMLTextAreaElement>(null);
  const editorRef = useRef<ClassicEditor | null>(null);
  const videoInput = useRef<HTMLInputElement>(null);
  const uploadController = useRef<AbortController | null>(null);
  const [value, setValue] = useState(initialValue);
  const [error, setError] = useState("");
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const ownerKind = owner?.kind;
  const ownerId = owner?.id;
  useEffect(() => {
    let cancelled = false;
    let editor: { destroy(): Promise<unknown> } | undefined;
    const field = element.current;
    if (!field) return;
    void import("ckeditor5").then(async ({ ClassicEditor, Essentials, Paragraph, Bold, Italic, Link, List, Heading, BlockQuote, Image, ImageInsert, ImageUpload, ImageToolbar, ImageTextAlternative, ImageStyle, ImageResize, MediaEmbed, GeneralHtmlSupport, Alignment, ButtonView, Plugin }) => {
      if (cancelled) return;
      class ArticleVideoUpload extends Plugin {
        init() {
          const editor = this.editor as ClassicEditor;
          editor.ui.componentFactory.add("uploadArticleVideo", locale => {
            const button = new ButtonView(locale);
            button.set({ label: "Tải video từ máy", icon: videoUploadIcon, tooltip: true });
            button.on("execute", () => videoInput.current?.click());
            return button;
          });
        }
      }
      const instance = await ClassicEditor.create({
        attachTo: field,
        licenseKey: "GPL",
        plugins: [Essentials, Paragraph, Bold, Italic, Link, List, Heading, BlockQuote, Image, ImageInsert, ImageUpload, ImageToolbar, ImageTextAlternative, ImageStyle, ImageResize, MediaEmbed, GeneralHtmlSupport, Alignment],
        extraPlugins: ownerKind === "article" && ownerId ? [ArticleVideoUpload] : [],
        toolbar: { items: ["undo", "redo", "|", "heading", "|", "bold", "italic", "link", "|", "bulletedList", "numberedList", "blockQuote", ...(ownerKind === "article" ? ["alignment"] : []), "|", ...(ownerKind && ownerId ? ["uploadImage"] : []), "insertImageViaUrl", ...(ownerKind === "article" && ownerId ? ["uploadArticleVideo"] : []), "mediaEmbed"], shouldNotGroupWhenFull: true },
        alignment: { options: [{ name: "left", className: "content-align-left" }, { name: "center", className: "content-align-center" }, { name: "right", className: "content-align-right" }] },
        htmlSupport: { allow: [{ name: "video", attributes: ["src", "controls", "preload"] }] },
        image: { toolbar: ["imageTextAlternative", "|", "imageStyle:alignLeft", "imageStyle:alignCenter", "imageStyle:alignRight", "|", "resizeImage"] },
        heading: { options: [{ model: "paragraph", title: "Đoạn văn", class: "ck-heading_paragraph" }, { model: "heading1", view: "h2", title: "Tiêu đề", class: "ck-heading_heading1" }, { model: "heading2", view: "h3", title: "Tiêu đề phụ", class: "ck-heading_heading2" }] },
      });
      editor = instance;
      if (cancelled) { await instance.destroy(); return; }
      editorRef.current = instance;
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
    return () => { cancelled = true; uploadController.current?.abort(); editorRef.current = null; if (editor) void editor.destroy(); };
  }, [ownerKind, ownerId, onPendingChange]);
  async function uploadVideo(file: File) {
    const instance = editorRef.current;
    if (!instance || !ownerKind || !ownerId || uploadingVideo) return;
    const controller = new AbortController(); uploadController.current = controller;
    const pending = instance.plugins.get("PendingActions");
    const action = pending.add("Đang tải video");
    setUploadingVideo(true); setError("");
    try {
      const body = new FormData(); body.set("upload", file);
      const result = await apiRequest<{ url: string }>(`/api/admin/content-media/${ownerKind}/${ownerId}`, { method: "POST", body, signal: controller.signal });
      if (!/^\/media\/content\/[a-f0-9]{32}$/.test(result.url)) throw new Error("Invalid URL");
      const view = instance.data.processor.toView(`<video src="${result.url}" controls preload="metadata"></video>`);
      instance.model.insertContent(instance.data.toModel(view));
    } catch {
      if (!controller.signal.aborted) setError("Không thể tải video. Hãy kiểm tra định dạng MP4/WebM, dung lượng và thử lại.");
    } finally {
      pending.remove(action); uploadController.current = null; setUploadingVideo(false);
    }
  }
  return <div className="space-y-2"><label className="block text-sm" htmlFor={`editor-${name}`}>{label}</label>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <textarea id={`editor-${name}`} ref={element} defaultValue={initialValue} onChange={e => setValue(e.target.value)} className="block min-h-32 w-full rounded-lg border border-input bg-transparent p-2" />
    {ownerKind === "article" && <><input ref={videoInput} type="file" accept="video/mp4,video/webm,.mp4,.webm" className="hidden" onChange={event => { const file = event.target.files?.[0]; event.target.value = ""; if (file) void uploadVideo(file); }} />{uploadingVideo && <p role="status" className="text-sm text-muted-foreground">Đang tải video...</p>}</>}
    <input type="hidden" name={name} form={form} value={value} />
  </div>;
}
