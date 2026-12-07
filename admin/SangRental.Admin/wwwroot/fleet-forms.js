import { invoke } from "./notifications.js";

// Native SSR navigation keeps a fresh authorized HTTP request for every write.
const approved = new WeakSet();
const submitted = new WeakSet();
document.addEventListener("submit", async event => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    if ((form.matches("[data-category-delete], [data-brand-delete]") || form.matches("[data-visibility-form]"))) {
        event.preventDefault();
        if (form.dataset.pending === "true") return;
        form.dataset.pending = "true";
        const boundary = form.querySelector("[data-notification-failure]");
        if (boundary) boundary.hidden = true;
        try {
            if (!await invoke("confirm", { message: form.dataset.confirmMessage || "confirmDelete" }, "vi")) return;
            form.querySelectorAll('button[type="submit"]').forEach(button => { button.disabled = true; });
            if (form.matches("[data-brand-delete]")) {
                const csrf = form.querySelector('input[name="__RequestVerificationToken"]')?.value;
                if (!csrf || !form.dataset.brandId || !form.dataset.version) throw new Error("Missing request data.");
                const response = await fetch(`/api/admin/catalog/brands/${encodeURIComponent(form.dataset.brandId)}`, {
                    method: "DELETE", credentials: "same-origin", headers: {
                        "X-CSRF-TOKEN": csrf, "If-Match": `"${form.dataset.version}"`
                    }
                });
                if (response.status !== 204) {
                    const problem = await response.json().catch(() => ({}));
                    if (boundary) boundary.textContent = problem.code === "catalog.brand_in_use"
                        ? "Không thể xóa hãng đang có mẫu xe. Vui lòng xử lý các mẫu xe liên kết trước."
                        : "Không thể xóa hãng. Hãy tải lại trang và thử lại.";
                    throw new Error("Delete failed.");
                }
                window.location.assign("/catalog#brand-heading");
            } else {
                HTMLFormElement.prototype.submit.call(form);
            }
        } catch {
            if (boundary) boundary.hidden = false;
            form.querySelectorAll('button[type="submit"]').forEach(button => { button.disabled = false; });
        } finally {
            form.dataset.pending = "false";
        }
        return;
    }
    if (!form.matches("[data-fleet-form]")) return;
    if (submitted.has(form)) { event.preventDefault(); return; }
    if (approved.has(form)) {
        approved.delete(form);
        submitted.add(form);
        return;
    }
    event.preventDefault();
    if (form.dataset.pending === "true" || !form.reportValidity()) return;
    form.dataset.pending = "true";
    form.setAttribute("aria-busy", "true");
    let loadingToken = null;
    try {
        const sensitive = form.dataset.confirm === "true"
            || form.querySelector('[name="Input.ConfirmInitialInspection"]')?.checked
            || form.querySelector('[name="Input.Status"]')?.value === "Skipped";
        if (sensitive && !await invoke("confirm", { message: form.dataset.confirmMessage || "confirm" }, "vi")) return;
        loadingToken = await invoke("loading", { message: "loading" }, "vi");
        if (loadingToken == null) throw new Error("Loading notification is already active.");
        approved.add(form);
        HTMLFormElement.prototype.requestSubmit.call(form);
        form.querySelectorAll('button[type="submit"]').forEach(button => { button.disabled = true; });
    } catch {
        approved.delete(form);
        if (loadingToken != null) {
            try { await invoke("closeLoading", { token: loadingToken }, "vi"); } catch { /* The form remains blocked. */ }
        }
        // Fail closed if the notification adapter cannot load; the inline boundary works without it.
        const boundary = form.querySelector("[data-notification-failure]");
        if (boundary) boundary.hidden = false;
    } finally {
        if (!submitted.has(form)) {
            form.dataset.pending = "false";
            form.removeAttribute("aria-busy");
        }
    }
}, true);

window.addEventListener("pageshow", () => {
    document.querySelectorAll("form[data-fleet-form]").forEach(form => {
        form.dataset.pending = "false";
        approved.delete(form);
        submitted.delete(form);
        form.removeAttribute("aria-busy");
        form.querySelectorAll('button[type="submit"]').forEach(button => { button.disabled = false; });
    });
});
