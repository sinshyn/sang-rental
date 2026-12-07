// Trim after editing, so spaces between words can still be typed naturally.
document.addEventListener("focusout", event => {
    const input = event.target;
    if (input instanceof HTMLInputElement && input.matches('[data-trim="true"]')) {
        input.value = input.value.trim();
    }
});

document.addEventListener("submit", event => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    const inputs = form.querySelectorAll('input[data-trim="true"]');
    for (const input of inputs) input.value = input.value.trim();
    if (inputs.length > 0 && !form.checkValidity()) {
        event.preventDefault();
        form.reportValidity();
    }
}, true);
