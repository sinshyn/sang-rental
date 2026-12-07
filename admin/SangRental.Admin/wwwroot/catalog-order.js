import { invoke } from "./notifications.js";

let pending = false;
let dragged = null;
const list = () => document.getElementById("model-order-list");
function rows() { return Array.from(list()?.querySelectorAll("tr[data-model-id]") ?? []); }
function renumber() { rows().forEach((row, index) => { const input = row.querySelector(".model-order-input"); input.value = index + 1; input.max = rows().length; }); }
async function move(row, position) {
    if (pending || !row) { renumber(); return; }
    const original = rows();
    if (!Number.isInteger(position) || position < 1 || position > original.length) { renumber(); return; }
    const items = original.map(r => ({ id: r.dataset.modelId, version: r.dataset.version }));
    const reordered = original.filter(r => r !== row);
    reordered.splice(position - 1, 0, row);
    reordered.forEach(r => list().appendChild(r));
    renumber();
    pending = true;
    list().setAttribute("aria-busy", "true");
    const message = document.getElementById("model-order-message");
    message.textContent = "Đang lưu thứ tự…";
    try {
        const token = document.querySelector('#model-order-form input[name="__RequestVerificationToken"]')?.value;
        const response = await fetch('/api/admin/catalog/model-order', { method: 'PUT', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': token }, body: JSON.stringify({ id: row.dataset.modelId, position, items }) });
        if (!response.ok) throw new Error();
        const saved = await response.json();
        for (const item of saved) {
            const current = rows().find(r => r.dataset.modelId === item.id);
            if (current) current.dataset.version = item.version;
            const status = document.querySelector(`#status-model-${item.id}`)?.form?.querySelector('[name="Submitted.Version"]');
            if (status) status.value = item.version;
        }
        message.textContent = "Đã lưu thứ tự.";
    } catch {
        original.forEach(r => list().appendChild(r)); renumber();
        message.textContent = "Không thể lưu thứ tự hoặc dữ liệu đã thay đổi. Hãy tải lại trang trước khi thử lại.";
        try { await invoke("error", { message: "error" }, "vi"); } catch { }
    } finally { pending = false; list()?.removeAttribute("aria-busy"); }
}
document.addEventListener('change', event => { if (event.target.matches?.('.model-order-input')) move(event.target.closest('tr'), Number(event.target.value)); });
document.addEventListener('dragstart', event => { const row = event.target.closest?.('#model-order-list tr'); if (!row || pending) { event.preventDefault(); return; } dragged = row; event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', row.dataset.modelId); });
document.addEventListener('dragover', event => { if (dragged && event.target.closest?.('#model-order-list tr')) event.preventDefault(); });
document.addEventListener('drop', event => { const target = event.target.closest?.('#model-order-list tr'); if (!dragged || !target) return; event.preventDefault(); const position = rows().indexOf(target) + 1; const row = dragged; dragged = null; if (row !== target) move(row, position); });
document.addEventListener('dragend', () => { dragged = null; });
