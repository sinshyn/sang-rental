const previews = new WeakMap();

document.addEventListener("change", event => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || !input.matches("[data-image-preview]")) return;
    const container = input.form?.querySelector(`[data-preview="${input.dataset.imagePreview}"]`);
    if (!container) return;
    if (input.dataset.imagePreview === "gallery") {
        const selected = new DataTransfer();
        for (const file of input._galleryFiles ?? []) selected.items.add(file);
        for (const file of input.files ?? []) selected.items.add(file);
        input._galleryFiles = Array.from(selected.files);
        input.files = selected.files;
    }
    const thumbnail = input.form?.querySelector('[data-image-preview="thumbnail"]');
    const gallery = input.form?.querySelector('[data-image-preview="gallery"]');
    const count = (thumbnail?.files?.length ?? 0) + (gallery?.files?.length ?? 0);
    gallery?.setCustomValidity(count > 10 ? "Chọn tối đa 10 ảnh, bao gồm ảnh đại diện." : "");
    for (const url of previews.get(input) ?? []) URL.revokeObjectURL(url);
    container.replaceChildren();
    const urls = [];
    for (const file of input.files ?? []) {
        if (!file.type.startsWith("image/")) continue;
        const url = URL.createObjectURL(file);
        urls.push(url);
        const figure = document.createElement("figure");
        const image = document.createElement("img");
        image.src = url;
        image.alt = `Xem trước ${file.name}`;
        image.className = "model-image-preview";
        const caption = document.createElement("figcaption");
        caption.textContent = file.name;
        figure.append(image, caption);
        if (input.dataset.imagePreview === "gallery") {
            const remove = document.createElement("button");
            remove.type = "button";
            remove.textContent = "Xóa ảnh";
            remove.setAttribute("aria-label", `Xóa ảnh ${file.name}`);
            remove.addEventListener("click", () => {
                const remaining = new DataTransfer();
                const index = Array.from(container.children).indexOf(figure);
                input._galleryFiles.forEach((item, i) => { if (i !== index) remaining.items.add(item); });
                input._galleryFiles = [];
                input.files = remaining.files;
                input.dispatchEvent(new Event("change", { bubbles: true }));
            });
            figure.append(remove);
        }
        container.append(figure);
    }
    previews.set(input, urls);
});
