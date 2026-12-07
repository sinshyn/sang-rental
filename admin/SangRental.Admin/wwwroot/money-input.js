function parseVietnameseMoney(value) {
    if (!value) return { display: "", raw: "" };
    if (!/^[0-9.,]+$/.test(value) || (value.match(/,/g) || []).length > 1)
        return { error: true };
    const [integerPart, fraction] = value.split(",");
    const digits = integerPart.replace(/\./g, "");
    if (!digits || digits.length > 17 || (fraction !== undefined && fraction.length > 2))
        return { error: true };
    const display = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".") + (fraction === undefined ? "" : "," + fraction);
    return { display, raw: digits + (fraction === undefined || fraction === "" ? "" : "." + fraction) };
}

function enhanceMoneyInput(original) {
    if (original.dataset.moneyEnhanced === "true") return;
    original.dataset.moneyEnhanced = "true";
    const input = document.createElement("input");
    input.type = "text";
    input.inputMode = "decimal";
    input.autocomplete = "off";
    input.required = original.required;
    input.id = original.id;
    original.removeAttribute("id");
    for (const attribute of ["class", "aria-describedby", "aria-label", "aria-invalid"])
        if (original.hasAttribute(attribute)) input.setAttribute(attribute, original.getAttribute(attribute));
    const initialValue = original.value;
    original.before(input);
    original.type = "hidden";
    original.required = false;

    function update() {
        const before = input.value.slice(0, input.selectionStart ?? input.value.length).replace(/\./g, "").length;
        const result = parseVietnameseMoney(input.value);
        const nonPositive = result.raw && !/[1-9]/.test(result.raw);
        input.setCustomValidity(result.error ? "Nhập số tiền hợp lệ, tối đa hai chữ số sau dấu phẩy." : nonPositive ? "Giá phải lớn hơn 0." : "");
        if (result.error) { original.value = ""; return; }
        input.value = result.display;
        original.value = result.raw;
        let position = 0, significant = 0;
        while (position < input.value.length && significant < before) {
            if (input.value[position] !== ".") significant++;
            position++;
        }
        input.setSelectionRange(position, position);
    }
    input.value = initialValue.replace(".", ",");
    update();
    input.addEventListener("beforeinput", event => {
        if (input.selectionStart !== input.selectionEnd) return;
        const caret = input.selectionStart;
        if (event.inputType === "deleteContentBackward" && caret > 1 && input.value[caret - 1] === ".") {
            event.preventDefault();
            input.setRangeText("", caret - 2, caret, "end");
            update();
        } else if (event.inputType === "deleteContentForward" && input.value[caret] === "." && caret + 1 < input.value.length) {
            event.preventDefault();
            input.setRangeText("", caret, caret + 2, "end");
            update();
        }
    });
    input.addEventListener("input", update);
}

function enhanceWithin(root) {
    if (root.matches?.("input[data-money-input]")) enhanceMoneyInput(root);
    root.querySelectorAll?.("input[data-money-input]").forEach(enhanceMoneyInput);
}
enhanceWithin(document);
new MutationObserver(records => records.forEach(record => record.addedNodes.forEach(node => {
    if (node.nodeType === 1) enhanceWithin(node);
}))).observe(document.documentElement, { childList: true, subtree: true });
