// The advanced model form uses static SSR, so keep the suggestion in the native form.
const manualEdits = new WeakMap();

function modelCode(name) {
    return name.toLowerCase().normalize("NFD")
        .replace(/\p{M}/gu, "").replace(/đ/g, "d")
        .replace(/[^a-z0-9\s-]/g, "").replace(/[\s-]+/g, "-")
        .replace(/^-|-$/g, "").slice(0, 64).replace(/-+$/g, "");
}

document.addEventListener("input", event => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) return;
    const form = input.form;
    if (!form) return;
    const name = form.querySelector('[data-model-code-name="true"]');
    const code = form.querySelector('[data-model-code="true"]');
    if (!name || !code) return;

    if (!manualEdits.has(code)) manualEdits.set(code, code.value !== "");
    if (input === code) {
        manualEdits.set(code, code.value !== "");
        if (code.value === "") code.value = modelCode(name.value);
    } else if (input === name && !manualEdits.get(code)) {
        code.value = modelCode(name.value);
    }
});
