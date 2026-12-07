function updateSurchargeFields(toggle) {
    const fields = toggle.form?.querySelector("[data-surcharge-fields]");
    if (!fields) return;
    fields.hidden = !toggle.checked;
    fields.disabled = !toggle.checked;
    fields.querySelectorAll("input").forEach(input => { input.required = toggle.checked; });
}
document.querySelectorAll("[data-surcharge-toggle]").forEach(updateSurchargeFields);
document.addEventListener("change", event => {
    if (event.target instanceof HTMLInputElement && event.target.matches("[data-surcharge-toggle]")) updateSurchargeFields(event.target);
});
