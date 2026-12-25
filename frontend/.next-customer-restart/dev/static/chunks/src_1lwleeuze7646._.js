(globalThis["TURBOPACK"] || (globalThis["TURBOPACK"] = [])).push([typeof document === "object" ? document.currentScript : undefined,
"[project]/src/components/customer/booking-history.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "BookingHistory",
    ()=>BookingHistory
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$messages$2f$customer$2d$auth$2e$json$2e5b$json$5d2e$cjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/messages/customer-auth.json.[json].cjs [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$catalog$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/catalog/money.ts [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
"use client";
;
;
;
const text = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$messages$2f$customer$2d$auth$2e$json$2e5b$json$5d2e$cjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].vi;
const date = new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "Asia/Ho_Chi_Minh"
});
function status(value) {
    return ({
        Held: text.statusHeld,
        Expired: text.statusExpired,
        Confirmed: text.statusConfirmed,
        Cancelled: text.statusCancelled
    })[value] ?? text.statusOther;
}
function BookingHistory() {
    _s();
    const [page, setPage] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(1);
    const [history, setHistory] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(null);
    const [error, setError] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(false);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "BookingHistory.useEffect": ()=>{
            const controller = new AbortController();
            async function load() {
                try {
                    const response = await fetch(`/api/customer/bookings?page=${page}`, {
                        cache: "no-store",
                        credentials: "same-origin",
                        signal: controller.signal
                    });
                    if (!response.ok) throw new Error("history unavailable");
                    const value = await response.json();
                    setHistory(value);
                    setError(false);
                } catch  {
                    if (!controller.signal.aborted) {
                        setHistory(null);
                        setError(true);
                    }
                }
            }
            void load();
            return ({
                "BookingHistory.useEffect": ()=>controller.abort()
            })["BookingHistory.useEffect"];
        }
    }["BookingHistory.useEffect"], [
        page
    ]);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
        className: "mx-auto max-w-4xl px-4 py-12",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                className: "text-3xl font-bold text-[#123c50]",
                children: text.history
            }, void 0, false, {
                fileName: "[project]/src/components/customer/booking-history.tsx",
                lineNumber: 31,
                columnNumber: 60
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "mt-3 text-slate-600",
                children: text.historyDescription
            }, void 0, false, {
                fileName: "[project]/src/components/customer/booking-history.tsx",
                lineNumber: 31,
                columnNumber: 129
            }, this),
            error && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                role: "alert",
                className: "mt-6 text-red-700",
                children: text.historyError
            }, void 0, false, {
                fileName: "[project]/src/components/customer/booking-history.tsx",
                lineNumber: 32,
                columnNumber: 15
            }, this),
            history && history.items.length === 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                className: "mt-6",
                children: text.historyEmpty
            }, void 0, false, {
                fileName: "[project]/src/components/customer/booking-history.tsx",
                lineNumber: 33,
                columnNumber: 47
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "mt-6 grid gap-4",
                children: history?.items.map((item)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("article", {
                        className: "rounded-2xl bg-white p-5 shadow-sm",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "flex flex-wrap items-center justify-between gap-2",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                        className: "text-lg font-bold",
                                        children: item.modelName
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/customer/booking-history.tsx",
                                        lineNumber: 34,
                                        columnNumber: 203
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "rounded-full bg-[#e9f5ff] px-3 py-1 text-sm font-semibold",
                                        children: status(item.status)
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/customer/booking-history.tsx",
                                        lineNumber: 34,
                                        columnNumber: 258
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/customer/booking-history.tsx",
                                lineNumber: 34,
                                columnNumber: 136
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "mt-3 text-sm",
                                children: [
                                    text.bookingCode,
                                    ": ",
                                    item.paymentReference
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/customer/booking-history.tsx",
                                lineNumber: 34,
                                columnNumber: 368
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "mt-3 text-sm",
                                children: [
                                    text.pickup,
                                    ": ",
                                    date.format(new Date(item.pickupUtc))
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/customer/booking-history.tsx",
                                lineNumber: 34,
                                columnNumber: 443
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "mt-1 text-sm",
                                children: [
                                    text.return,
                                    ": ",
                                    date.format(new Date(item.returnUtc))
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/customer/booking-history.tsx",
                                lineNumber: 34,
                                columnNumber: 529
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "mt-3 font-semibold",
                                children: [
                                    text.total,
                                    ": ",
                                    (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$catalog$2f$money$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["formatVnd"])(item.totalAmount.toFixed(2))
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/customer/booking-history.tsx",
                                lineNumber: 34,
                                columnNumber: 615
                            }, this)
                        ]
                    }, item.id, true, {
                        fileName: "[project]/src/components/customer/booking-history.tsx",
                        lineNumber: 34,
                        columnNumber: 66
                    }, this))
            }, void 0, false, {
                fileName: "[project]/src/components/customer/booking-history.tsx",
                lineNumber: 34,
                columnNumber: 5
            }, this),
            history && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "mt-6 flex gap-3",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        type: "button",
                        disabled: page === 1,
                        onClick: ()=>setPage(page - 1),
                        className: "rounded-lg border px-4 py-2 disabled:opacity-40",
                        children: text.previous
                    }, void 0, false, {
                        fileName: "[project]/src/components/customer/booking-history.tsx",
                        lineNumber: 35,
                        columnNumber: 50
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        type: "button",
                        disabled: !history.hasNext,
                        onClick: ()=>setPage(page + 1),
                        className: "rounded-lg border px-4 py-2 disabled:opacity-40",
                        children: text.next
                    }, void 0, false, {
                        fileName: "[project]/src/components/customer/booking-history.tsx",
                        lineNumber: 35,
                        columnNumber: 212
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/components/customer/booking-history.tsx",
                lineNumber: 35,
                columnNumber: 17
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/src/components/customer/booking-history.tsx",
        lineNumber: 31,
        columnNumber: 10
    }, this);
}
_s(BookingHistory, "9SjVQR9nsjiaoBQA3eOt903vNHU=");
_c = BookingHistory;
var _c;
__turbopack_context__.k.register(_c, "BookingHistory");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/lib/catalog/money.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

/** Formats a server-provided decimal string without converting money to floating point. */ __turbopack_context__.s([
    "formatVnd",
    ()=>formatVnd
]);
function formatVnd(value) {
    if (!/^\d+\.\d{2}$/.test(value)) return "—";
    const [whole, fraction] = value.split(".");
    return `${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ".")}${fraction === "00" ? "" : `,${fraction}`} VND`;
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/messages/customer-auth.json.[json].cjs [app-client] (ecmascript)", ((__turbopack_context__, module, exports) => {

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
        "passwordInvalid": "Mật khẩu phải gồm chữ hoa, chữ thường, số và ký tự đặc biệt.",
        "googleDivider": "HO?C ??NG NH?P V?I",
        "googleTitle": "??ng nh?p v?i Google",
        "googleIntro": "Vui l?ng ch?n t?n ??ng nh?p cho t?i kho?n SangRental.",
        "googleCancel": "H?y",
        "googleContinue": "Ti?p t?c",
        "googleUsernameDuplicate": "T?n ??ng nh?p ?? ???c s? d?ng. Vui l?ng ch?n t?n kh?c.",
        "googleEmailDuplicate": "Email n?y ?? ???c s? d?ng b?i m?t t?i kho?n kh?c.",
        "googleFailed": "Kh?ng th? ??ng nh?p v?i Google. Vui l?ng th? l?i.",
        "googleUnavailable": "Kh?ng th? t?i ??ng nh?p Google. Vui l?ng th? l?i."
    }
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
]);

//# sourceMappingURL=src_1lwleeuze7646._.js.map