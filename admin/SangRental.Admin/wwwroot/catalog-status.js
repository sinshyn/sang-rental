import { invoke } from "./notifications.js";

let pending = false;
document.addEventListener("change", async event => {
    const select = event.target;
    if (!(select instanceof HTMLSelectElement) || !select.matches(".catalog-status-select")) return;
    const form = select.form;
    if (!form) return;
    const original = select.dataset.savedStatus ?? select.querySelector("option[selected]")?.value;
    if (pending) { select.value = original; return; }
    pending = true;
    let saved = false;
    form.setAttribute("aria-busy", "true");
    select.disabled = true;
    try {
        // Capture before disabling the select so its value is included in the POST.
        const data = new FormData(form);
        data.set("Submitted.Status", select.value);
        const response = await fetch(form.action || location.href, {
            method: "POST", body: data, credentials: "same-origin", redirect: "follow"
        });
        if (!response.ok || !response.redirected) throw new Error("Status update failed");
        const page = new DOMParser().parseFromString(await response.text(), "text/html");
        const refreshed = page.getElementById(select.id);
        if (!refreshed || page.querySelector("[data-catalog-status-error]")) throw new Error("Status refresh failed");
        // Category changes can also change model statuses and row versions.
        for (const current of document.querySelectorAll(".catalog-status-select")) {
            const next = page.getElementById(current.id);
            if (!next || !current.form || !next.form) continue;
            current.value = next.value;
            current.className = next.className;
            current.dataset.savedStatus = next.value;
            const version = current.form.querySelector('[name="Submitted.Version"]');
            const nextVersion = next.form.querySelector('[name="Submitted.Version"]');
            if (version && nextVersion) version.value = nextVersion.value;
        }
        for (const current of document.querySelectorAll("#model-order-list tr[data-model-id]")) {
            const next = page.querySelector(`#model-order-list tr[data-model-id="${current.dataset.modelId}"]`);
            if (next) current.dataset.version = next.dataset.version;
        }
        const currentChoices = document.querySelectorAll(".model-choice");
        const nextChoices = page.querySelectorAll(".model-choice");
        currentChoices.forEach((choice, index) => {
            const label = choice.querySelector("small");
            const nextLabel = nextChoices[index]?.querySelector("small");
            if (label && nextLabel) label.textContent = nextLabel.textContent;
        });
        const detail = document.querySelector("[data-model-status-label]");
        const nextDetail = page.querySelector("[data-model-status-label]");
        if (detail && nextDetail) detail.textContent = nextDetail.textContent;
        saved = true;
    } catch {
        if (original) select.value = original;
        try { await invoke("error", { message: "error" }, "vi"); } catch { form.querySelector("[data-status-failure]").hidden = false; }
    } finally {
        select.disabled = false;
        form.removeAttribute("aria-busy");
        pending = false;
    }
    if (saved) {
        // Visibility actions on the publication page depend on model state and row versions.
        if (location.pathname === "/catalog/publication") { location.reload(); return; }
        try { await invoke("toast", { message: "ready", type: "success" }, "vi"); } catch { /* The saved status remains valid even if the notification fails. */ }
    }
});
