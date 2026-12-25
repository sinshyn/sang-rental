module.exports = [
"[project]/src/components/customer/confirm-email.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "ConfirmEmail",
    ()=>ConfirmEmail
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$messages$2f$customer$2d$auth$2e$json$2e5b$json$5d2e$cjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/messages/customer-auth.json.[json].cjs [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$customer$2f$customer$2d$auth$2d$form$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/customer/customer-auth-form.tsx [app-ssr] (ecmascript)");
"use client";
;
;
;
;
const text = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$messages$2f$customer$2d$auth$2e$json$2e5b$json$5d2e$cjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"].vi;
function ConfirmEmail() {
    const [request, setRequest] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [busy, setBusy] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    const [message, setMessage] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("");
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        const params = new URLSearchParams(window.location.hash.slice(1));
        const userId = params.get("userId"), token = params.get("token");
        let active = true;
        queueMicrotask(()=>{
            if (!active) return;
            window.history.replaceState(null, "", window.location.pathname);
            if (userId && token) setRequest({
                userId,
                token
            });
            else setMessage(text.confirmFailed);
        });
        return ()=>{
            active = false;
        };
    }, []);
    async function confirm() {
        if (!request || busy) return;
        setBusy(true);
        try {
            const response = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$customer$2f$customer$2d$auth$2d$form$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["customerMutation"])("confirm", request);
            setMessage(response.ok ? text.confirmed : text.confirmFailed);
            setRequest(null);
        } catch  {
            setMessage(text.confirmFailed);
        } finally{
            setBusy(false);
        }
    }
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
        className: "mx-auto max-w-lg px-4 py-12",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                className: "text-3xl font-bold text-[#123c50]",
                children: text.confirmTitle
            }, void 0, false, {
                fileName: "[project]/src/components/customer/confirm-email.tsx",
                lineNumber: 33,
                columnNumber: 59
            }, this),
            message && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                role: "status",
                className: "mt-5",
                children: message
            }, void 0, false, {
                fileName: "[project]/src/components/customer/confirm-email.tsx",
                lineNumber: 34,
                columnNumber: 17
            }, this),
            request && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                type: "button",
                onClick: ()=>void confirm(),
                disabled: busy,
                className: "mt-6 rounded-xl bg-[#087ea4] px-6 py-3 font-bold text-white disabled:opacity-60",
                children: busy ? text.busy : text.confirm
            }, void 0, false, {
                fileName: "[project]/src/components/customer/confirm-email.tsx",
                lineNumber: 35,
                columnNumber: 17
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/src/components/customer/confirm-email.tsx",
        lineNumber: 33,
        columnNumber: 10
    }, this);
}
}),
"[project]/src/components/customer/customer-auth-form.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "CustomerAuthForm",
    ()=>CustomerAuthForm,
    "customerMutation",
    ()=>customerMutation
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$messages$2f$customer$2d$auth$2e$json$2e5b$json$5d2e$cjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/messages/customer-auth.json.[json].cjs [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$react$2d$fontawesome$2f$dist$2f$index$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/@fortawesome/react-fontawesome/dist/index.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$free$2d$solid$2d$svg$2d$icons$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/@fortawesome/free-solid-svg-icons/index.mjs [app-ssr] (ecmascript)");
"use client";
;
;
;
;
;
;
const text = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$messages$2f$customer$2d$auth$2e$json$2e5b$json$5d2e$cjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"].vi;
const input = "block h-11 w-full rounded-full border border-[#bfc8cd] bg-white pl-10 pr-11 text-sm font-normal text-[#181c1e] outline-none focus:border-[#005267] focus:ring-1 focus:ring-[#005267]";
async function customerMutation(path, body) {
    const csrf = await fetch("/api/customer/csrf", {
        cache: "no-store",
        credentials: "same-origin"
    });
    if (!csrf.ok) throw new Error("csrf unavailable");
    const data = await csrf.json();
    return fetch(`/api/customer/auth/${path}`, {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: {
            "Content-Type": "application/json",
            "X-CSRF-TOKEN": data.requestToken
        },
        body: JSON.stringify(body)
    });
}
function CustomerAuthForm({ identityEnabled }) {
    const [register, setRegister] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    const [busy, setBusy] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    const [message, setMessage] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("");
    const [username, setUsername] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [showPassword, setShowPassword] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    const [errors, setErrors] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])({});
    function validateField(field, value) {
        if (!value.trim()) return text.fieldRequired;
        if (field === "username" && !/^[a-zA-Z0-9._@+\-]+$/.test(value.trim())) return text.usernameInvalid;
        if (field === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) return text.emailInvalid;
        if (field === "password" && register) {
            if (value.length < 8) return text.passwordTooShort;
            if (!/[A-Z]/.test(value) || !/[a-z]/.test(value) || !/[0-9]/.test(value) || !/[^a-zA-Z0-9]/.test(value)) return text.passwordInvalid;
        }
        return "";
    }
    function validateInput(field, value) {
        setErrors((previous)=>({
                ...previous,
                [field]: validateField(field, value)
            }));
    }
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        if (!identityEnabled) return;
        const controller = new AbortController();
        async function load() {
            try {
                const response = await fetch("/api/customer/auth/session", {
                    cache: "no-store",
                    credentials: "same-origin",
                    signal: controller.signal
                });
                if (response.ok) {
                    const session = await response.json();
                    setUsername(session.username);
                }
            } catch  {}
        }
        void load();
        return ()=>controller.abort();
    }, [
        identityEnabled
    ]);
    async function logout() {
        if (busy) return;
        setBusy(true);
        setMessage("");
        try {
            const response = await customerMutation("logout", {});
            if (response.ok) {
                setUsername(null);
                setMessage(text.loggedOut);
            } else setMessage(text.failed);
        } catch  {
            setMessage(text.failed);
        } finally{
            setBusy(false);
        }
    }
    async function submit(event) {
        event.preventDefault();
        if (busy || !identityEnabled) return;
        const form = event.currentTarget;
        const data = new FormData(form);
        const username = String(data.get("username") ?? "").trim();
        const password = String(data.get("password") ?? "");
        const email = String(data.get("email") ?? "").trim();
        const fields = register ? {
            username,
            email,
            password
        } : {
            username,
            password
        };
        const nextErrors = Object.fromEntries(Object.entries(fields).map(([key, value])=>[
                key,
                validateField(key, value)
            ]));
        setErrors(nextErrors);
        if (Object.values(nextErrors).some(Boolean)) return;
        setBusy(true);
        setMessage("");
        try {
            const response = await customerMutation(register ? "register" : "login", register ? {
                username,
                password,
                email
            } : {
                username,
                password
            });
            setMessage(response.ok ? register ? text.registered : text.loggedIn : text.failed);
            if (response.ok) {
                form.reset();
                if (register) setRegister(false);
                else setUsername(username);
            }
        } catch  {
            setMessage(text.failed);
        } finally{
            setBusy(false);
        }
    }
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
        className: "flex min-h-[650px] items-center justify-center bg-[#f1f4f6] px-6 py-16",
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: "w-full max-w-md space-y-4",
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "flex flex-col gap-6 rounded-3xl border border-[#bfc8cd] bg-white p-6 shadow-sm sm:p-8",
                    children: username ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "space-y-4",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                                className: "text-center text-2xl font-bold text-[#181c1e]",
                                children: text.title
                            }, void 0, false, {
                                fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                                lineNumber: 86,
                                columnNumber: 44
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                children: [
                                    text.username,
                                    ": ",
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("strong", {
                                        children: username
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                                        lineNumber: 86,
                                        columnNumber: 143
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                                lineNumber: 86,
                                columnNumber: 123
                            }, this),
                            message && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                role: "status",
                                className: "text-sm",
                                children: message
                            }, void 0, false, {
                                fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                                lineNumber: 86,
                                columnNumber: 186
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
                                href: "/tai-khoan/don-dat-xe",
                                className: "block rounded-full bg-[#005267] px-6 py-3 text-center text-sm font-semibold text-white",
                                children: text.history
                            }, void 0, false, {
                                fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                                lineNumber: 86,
                                columnNumber: 237
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                type: "button",
                                onClick: ()=>void logout(),
                                disabled: busy,
                                className: "w-full rounded-full border border-[#bfc8cd] px-6 py-3 text-sm font-semibold text-[#005267] disabled:opacity-60",
                                children: busy ? text.busy : text.logout
                            }, void 0, false, {
                                fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                                lineNumber: 86,
                                columnNumber: 392
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                        lineNumber: 86,
                        columnNumber: 17
                    }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "grid grid-cols-2 rounded-full border border-[#bfc8cd] bg-[#eceef0] p-1",
                                role: "group",
                                "aria-label": text.accountMode,
                                children: [
                                    false,
                                    true
                                ].map((value)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                        type: "button",
                                        onClick: ()=>{
                                            setRegister(value);
                                            setMessage("");
                                            setShowPassword(false);
                                            setErrors({});
                                        },
                                        "aria-pressed": register === value,
                                        className: `rounded-full py-2 text-sm font-semibold ${register === value ? "bg-[#005267] text-white" : "text-[#3f484c]"}`,
                                        children: value ? text.registerTab : text.login
                                    }, String(value), false, {
                                        fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                                        lineNumber: 87,
                                        columnNumber: 175
                                    }, this))
                            }, void 0, false, {
                                fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                                lineNumber: 87,
                                columnNumber: 5
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("form", {
                                noValidate: true,
                                onSubmit: submit,
                                className: "flex flex-col gap-4",
                                "aria-busy": busy,
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "text-center",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                                                className: "text-2xl font-bold text-[#181c1e]",
                                                children: register ? text.registerHeading : text.loginHeading
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                                                lineNumber: 88,
                                                columnNumber: 118
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                className: "mt-1 text-sm text-[#3f484c]",
                                                children: register ? text.registerIntro : text.loginIntro
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                                                lineNumber: 88,
                                                columnNumber: 226
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                                        lineNumber: 88,
                                        columnNumber: 89
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                        className: "space-y-1 text-sm font-semibold text-[#181c1e]",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                children: text.username
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                                                lineNumber: 89,
                                                columnNumber: 73
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                className: "relative block",
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$react$2d$fontawesome$2f$dist$2f$index$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["FontAwesomeIcon"], {
                                                        icon: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$free$2d$solid$2d$svg$2d$icons$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["faCircleUser"],
                                                        className: "absolute left-3 top-1/2 -translate-y-1/2 text-[#3f484c]",
                                                        "aria-hidden": "true"
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                                                        lineNumber: 89,
                                                        columnNumber: 134
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                        className: input,
                                                        name: "username",
                                                        onBlur: (event)=>validateInput("username", event.target.value),
                                                        onChange: (event)=>{
                                                            if (errors.username) validateInput("username", event.target.value);
                                                        },
                                                        "aria-invalid": !!errors.username,
                                                        "aria-describedby": errors.username ? "username-error" : undefined,
                                                        placeholder: text.usernamePlaceholder,
                                                        autoComplete: "username",
                                                        required: true,
                                                        maxLength: 256
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                                                        lineNumber: 89,
                                                        columnNumber: 260
                                                    }, this)
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                                                lineNumber: 89,
                                                columnNumber: 101
                                            }, this),
                                            errors.username && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                id: "username-error",
                                                role: "alert",
                                                className: "block text-xs font-normal text-red-700",
                                                children: errors.username
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                                                lineNumber: 89,
                                                columnNumber: 673
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                                        lineNumber: 89,
                                        columnNumber: 7
                                    }, this),
                                    register && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                        className: "space-y-1 text-sm font-semibold text-[#181c1e]",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                children: text.email
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                                                lineNumber: 90,
                                                columnNumber: 86
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                className: "relative block",
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$react$2d$fontawesome$2f$dist$2f$index$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["FontAwesomeIcon"], {
                                                        icon: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$free$2d$solid$2d$svg$2d$icons$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["faEnvelope"],
                                                        className: "absolute left-3 top-1/2 -translate-y-1/2 text-[#3f484c]",
                                                        "aria-hidden": "true"
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                                                        lineNumber: 90,
                                                        columnNumber: 144
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                        className: input,
                                                        name: "email",
                                                        onBlur: (event)=>validateInput("email", event.target.value),
                                                        onChange: (event)=>{
                                                            if (errors.email) validateInput("email", event.target.value);
                                                        },
                                                        "aria-invalid": !!errors.email,
                                                        "aria-describedby": errors.email ? "email-error" : undefined,
                                                        type: "email",
                                                        placeholder: text.emailPlaceholder,
                                                        autoComplete: "email",
                                                        required: true,
                                                        maxLength: 254
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                                                        lineNumber: 90,
                                                        columnNumber: 268
                                                    }, this)
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                                                lineNumber: 90,
                                                columnNumber: 111
                                            }, this),
                                            errors.email && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                id: "email-error",
                                                role: "alert",
                                                className: "block text-xs font-normal text-red-700",
                                                children: errors.email
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                                                lineNumber: 90,
                                                columnNumber: 664
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                                        lineNumber: 90,
                                        columnNumber: 20
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                        className: "space-y-1 text-sm font-semibold text-[#181c1e]",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                children: text.password
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                                                lineNumber: 91,
                                                columnNumber: 73
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                className: "relative block",
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$react$2d$fontawesome$2f$dist$2f$index$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["FontAwesomeIcon"], {
                                                        icon: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$free$2d$solid$2d$svg$2d$icons$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["faLock"],
                                                        className: "absolute left-3 top-1/2 -translate-y-1/2 text-[#3f484c]",
                                                        "aria-hidden": "true"
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                                                        lineNumber: 91,
                                                        columnNumber: 134
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                        className: input,
                                                        name: "password",
                                                        onBlur: (event)=>validateInput("password", event.target.value),
                                                        onChange: (event)=>{
                                                            if (errors.password) validateInput("password", event.target.value);
                                                        },
                                                        "aria-invalid": !!errors.password,
                                                        "aria-describedby": errors.password ? "password-error" : undefined,
                                                        type: showPassword ? "text" : "password",
                                                        placeholder: text.passwordPlaceholder,
                                                        autoComplete: register ? "new-password" : "current-password",
                                                        required: true,
                                                        maxLength: 256,
                                                        minLength: register ? 8 : undefined
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                                                        lineNumber: 91,
                                                        columnNumber: 254
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                                        type: "button",
                                                        onClick: ()=>setShowPassword(!showPassword),
                                                        "aria-label": showPassword ? text.hidePassword : text.showPassword,
                                                        className: "absolute right-3 top-1/2 -translate-y-1/2 text-[#3f484c]",
                                                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$react$2d$fontawesome$2f$dist$2f$index$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["FontAwesomeIcon"], {
                                                            icon: showPassword ? __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$free$2d$solid$2d$svg$2d$icons$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["faEyeSlash"] : __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$free$2d$solid$2d$svg$2d$icons$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["faEye"],
                                                            "aria-hidden": "true"
                                                        }, void 0, false, {
                                                            fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                                                            lineNumber: 91,
                                                            columnNumber: 961
                                                        }, this)
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                                                        lineNumber: 91,
                                                        columnNumber: 757
                                                    }, this)
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                                                lineNumber: 91,
                                                columnNumber: 101
                                            }, this),
                                            errors.password ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                id: "password-error",
                                                role: "alert",
                                                className: "block text-xs font-normal text-red-700",
                                                children: errors.password
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                                                lineNumber: 91,
                                                columnNumber: 1075
                                            }, this) : register && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                className: "block text-xs font-normal text-[#3f484c]",
                                                children: text.passwordHelp
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                                                lineNumber: 91,
                                                columnNumber: 1204
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                                        lineNumber: 91,
                                        columnNumber: 7
                                    }, this),
                                    !identityEnabled && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                        role: "status",
                                        className: "rounded-xl border border-[#bfc8cd] bg-[#f1f4f6] p-3 text-sm text-[#3f484c]",
                                        children: text.identityUnavailable
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                                        lineNumber: 92,
                                        columnNumber: 28
                                    }, this),
                                    message && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                        role: "status",
                                        className: "rounded-xl border border-[#bfc8cd] bg-[#f1f4f6] p-3 text-sm text-[#3f484c]",
                                        children: message
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                                        lineNumber: 93,
                                        columnNumber: 19
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                        disabled: busy || !identityEnabled,
                                        className: "inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#005267] text-sm font-semibold text-white hover:bg-[#0a6c86] disabled:opacity-60",
                                        children: [
                                            busy ? text.busy : register ? text.registerTab : text.login,
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$react$2d$fontawesome$2f$dist$2f$index$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["FontAwesomeIcon"], {
                                                icon: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$free$2d$solid$2d$svg$2d$icons$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["faArrowRight"],
                                                "aria-hidden": "true"
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                                                lineNumber: 94,
                                                columnNumber: 273
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                                        lineNumber: 94,
                                        columnNumber: 7
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                                lineNumber: 88,
                                columnNumber: 5
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                        lineNumber: 86,
                        columnNumber: 633
                    }, this)
                }, void 0, false, {
                    fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                    lineNumber: 85,
                    columnNumber: 145
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "flex flex-wrap items-center justify-between gap-3 px-1 text-xs text-[#3f484c]",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$react$2d$fontawesome$2f$dist$2f$index$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["FontAwesomeIcon"], {
                                    icon: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$free$2d$solid$2d$svg$2d$icons$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["faShieldHalved"],
                                    className: "mr-2 text-[#005267]",
                                    "aria-hidden": "true"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                                    lineNumber: 95,
                                    columnNumber: 123
                                }, this),
                                text.support
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                            lineNumber: 95,
                            columnNumber: 117
                        }, this),
                        identityEnabled && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
                            href: "/tai-khoan/don-dat-xe",
                            className: "font-semibold text-[#005267]",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$react$2d$fontawesome$2f$dist$2f$index$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["FontAwesomeIcon"], {
                                    icon: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$free$2d$solid$2d$svg$2d$icons$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["faHeadset"],
                                    className: "mr-1",
                                    "aria-hidden": "true"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                                    lineNumber: 95,
                                    columnNumber: 332
                                }, this),
                                text.ordersLink
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                            lineNumber: 95,
                            columnNumber: 256
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/components/customer/customer-auth-form.tsx",
                    lineNumber: 95,
                    columnNumber: 22
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/src/components/customer/customer-auth-form.tsx",
            lineNumber: 85,
            columnNumber: 102
        }, this)
    }, void 0, false, {
        fileName: "[project]/src/components/customer/customer-auth-form.tsx",
        lineNumber: 85,
        columnNumber: 10
    }, this);
}
}),
"[project]/src/messages/customer-auth.json.[json].cjs [app-ssr] (ecmascript)", ((__turbopack_context__, module, exports) => {

module.exports = {
    "vi": {
        "title": "Tài khoản của bạn",
        "login": "Đăng nhập",
        "logout": "Đăng xuất",
        "register": "Tạo tài khoản",
        "username": "Tên đăng nhập",
        "email": "Email",
        "password": "Mật khẩu",
        "passwordHelp": "Ít nhất 8 ký tự, gồm chữ hoa, chữ thường, số và ký tự đặc biệt.",
        "busy": "Đang xử lý…",
        "registered": "Nếu thông tin hợp lệ, bạn có thể đăng nhập. Vui lòng kiểm tra email thông báo.",
        "failed": "Không thể xử lý yêu cầu. Vui lòng kiểm tra thông tin và thử lại.",
        "loggedIn": "Đăng nhập thành công.",
        "loggedOut": "Đã đăng xuất.",
        "confirmTitle": "Xác nhận email",
        "confirm": "Xác nhận địa chỉ email",
        "confirmed": "Email đã được xác nhận. Bạn có thể đăng nhập.",
        "confirmFailed": "Không thể xác nhận email. Liên kết có thể đã hết hạn hoặc không hợp lệ.",
        "history": "Đơn đặt xe của tôi",
        "historyDescription": "Các đơn được đặt khi bạn đăng nhập tài khoản này.",
        "historyEmpty": "Bạn chưa có đơn đặt xe nào trong tài khoản.",
        "historyError": "Không thể tải đơn đặt xe. Vui lòng đăng nhập và thử lại.",
        "bookingCode": "Mã đơn đặt xe",
        "total": "Tổng tiền",
        "pickup": "Nhận xe",
        "return": "Trả xe",
        "previous": "Trang trước",
        "next": "Trang sau",
        "statusHeld": "Chờ thanh toán",
        "statusExpired": "Hết thời gian giữ xe",
        "statusConfirmed": "Đã xác nhận",
        "statusCancelled": "Đã hủy",
        "statusOther": "Đang xử lý",
        "registerTab": "Đăng ký",
        "loginHeading": "Đăng nhập SangRental",
        "registerHeading": "Đăng ký tài khoản",
        "loginIntro": "Xem lịch sử đơn & nhận xe nhanh tại Đà Nẵng",
        "registerIntro": "Tạo tài khoản để quản lý chuyến đi của bạn",
        "usernamePlaceholder": "Nhập tên đăng nhập",
        "emailPlaceholder": "Nhập địa chỉ email",
        "passwordPlaceholder": "Nhập mật khẩu",
        "showPassword": "Hiện mật khẩu",
        "hidePassword": "Ẩn mật khẩu",
        "accountMode": "Chế độ tài khoản",
        "support": "Cần hỗ trợ? Liên hệ SangRental",
        "ordersLink": "Xem lịch sử đơn đặt xe",
        "identityUnavailable": "Chức năng đăng nhập và đăng ký đang được hoàn thiện. Vui lòng quay lại sau.",
        "fieldRequired": "Vui lòng nhập thông tin này.",
        "usernameInvalid": "Tên đăng nhập chỉ được chứa chữ cái, số và các ký tự . _ - @ +.",
        "emailInvalid": "Vui lòng nhập địa chỉ email hợp lệ.",
        "passwordTooShort": "Mật khẩu phải có ít nhất 8 ký tự.",
        "passwordInvalid": "Mật khẩu phải gồm chữ hoa, chữ thường, số và ký tự đặc biệt."
    }
};
}),
];

//# sourceMappingURL=src_0v1afslxm9jyz._.js.map