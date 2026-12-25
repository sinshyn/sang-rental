module.exports = [
"[project]/src/components/catalog/catalog-card.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "CatalogCard",
    ()=>CatalogCard
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$image$2d$component$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__Image__as__default$3e$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/image-component.js [app-ssr] (ecmascript) <export Image as default>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$catalog$2f$media$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/catalog/media.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$catalog$2f$money$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/catalog/money.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$catalog$2f$inquiry$2d$link$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/catalog/inquiry-link.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$messages$2f$pricing$2e$json$2e5b$json$5d2e$cjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/messages/pricing.json.[json].cjs [app-ssr] (ecmascript)");
;
;
;
;
;
;
;
function CatalogCard({ model, compact = false }) {
    const imageUrl = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$catalog$2f$media$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["catalogMediaUrl"])(model.primaryImage.imageId, model.primaryImage.fileName);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("article", {
        className: "flex min-w-0 flex-col overflow-hidden rounded-3xl border border-border bg-white shadow-sm",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: `relative ${compact ? "h-48 sm:h-auto sm:aspect-[4/3]" : "aspect-[4/3]"} w-full shrink-0 overflow-hidden bg-muted`,
                children: [
                    imageUrl ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$image$2d$component$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__Image__as__default$3e$__["default"], {
                        src: imageUrl,
                        alt: model.primaryImage.altText || model.displayName,
                        width: model.primaryImage.width,
                        height: model.primaryImage.height,
                        unoptimized: true,
                        className: "absolute inset-0 h-full w-full object-cover"
                    }, void 0, false, {
                        fileName: "[project]/src/components/catalog/catalog-card.tsx",
                        lineNumber: 13,
                        columnNumber: 19
                    }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "absolute inset-0 flex items-center justify-center text-sm text-muted-foreground",
                        children: "Ảnh đang chờ cấu hình"
                    }, void 0, false, {
                        fileName: "[project]/src/components/catalog/catalog-card.tsx",
                        lineNumber: 15,
                        columnNumber: 70
                    }, this),
                    model.isFeatured ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "absolute left-4 top-4 rounded-full bg-[#EBCB83] px-3 py-1 text-xs font-bold text-[#123C50]",
                        children: "Nổi bật"
                    }, void 0, false, {
                        fileName: "[project]/src/components/catalog/catalog-card.tsx",
                        lineNumber: 16,
                        columnNumber: 27
                    }, this) : null
                ]
            }, void 0, true, {
                fileName: "[project]/src/components/catalog/catalog-card.tsx",
                lineNumber: 12,
                columnNumber: 5
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: `flex flex-1 flex-col ${compact ? "p-4 sm:p-5" : "p-5"}`,
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: "text-xs font-semibold uppercase tracking-[0.15em] text-secondary",
                        children: [
                            model.brand.name,
                            " · ",
                            model.category.name
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/catalog/catalog-card.tsx",
                        lineNumber: 19,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                        className: "mt-2 break-words text-xl font-bold text-foreground",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
                            href: `/xe/${encodeURIComponent(model.code)}`,
                            className: "focus-visible:outline-2",
                            children: model.displayName
                        }, void 0, false, {
                            fileName: "[project]/src/components/catalog/catalog-card.tsx",
                            lineNumber: 20,
                            columnNumber: 74
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/src/components/catalog/catalog-card.tsx",
                        lineNumber: 20,
                        columnNumber: 7
                    }, this),
                    model.summary ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: "mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground",
                        children: model.summary
                    }, void 0, false, {
                        fileName: "[project]/src/components/catalog/catalog-card.tsx",
                        lineNumber: 21,
                        columnNumber: 24
                    }, this) : null,
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: "mt-auto pt-3 font-bold text-[#087ea4]",
                        children: model.dailyRate ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: "text-lg text-[#c62828]",
                                    children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$catalog$2f$money$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["formatVnd"])(model.dailyRate)
                                }, void 0, false, {
                                    fileName: "[project]/src/components/catalog/catalog-card.tsx",
                                    lineNumber: 22,
                                    columnNumber: 81
                                }, this),
                                " ",
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: "text-sm font-normal text-muted-foreground",
                                    children: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$messages$2f$pricing$2e$json$2e5b$json$5d2e$cjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"].vi.perDay
                                }, void 0, false, {
                                    fileName: "[project]/src/components/catalog/catalog-card.tsx",
                                    lineNumber: 22,
                                    columnNumber: 158
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/catalog/catalog-card.tsx",
                            lineNumber: 22,
                            columnNumber: 79
                        }, this) : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$messages$2f$pricing$2e$json$2e5b$json$5d2e$cjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"].vi.contact
                    }, void 0, false, {
                        fileName: "[project]/src/components/catalog/catalog-card.tsx",
                        lineNumber: 22,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: `gap-2 pt-3 ${compact ? "grid grid-cols-2" : "flex"}`,
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$catalog$2f$inquiry$2d$link$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["InquiryLink"], {
                                categoryCode: model.category.code,
                                modelName: model.displayName
                            }, void 0, false, {
                                fileName: "[project]/src/components/catalog/catalog-card.tsx",
                                lineNumber: 24,
                                columnNumber: 9
                            }, this),
                            process.env.BOOKING_UI_ENABLED === "true" ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
                                href: `/dat-xe/${encodeURIComponent(model.code)}`,
                                className: "flex min-h-11 min-w-0 flex-1 items-center justify-center rounded-xl bg-[#087ea4] px-3 py-2 text-center text-sm font-semibold text-white",
                                children: "Đặt ngay"
                            }, void 0, false, {
                                fileName: "[project]/src/components/catalog/catalog-card.tsx",
                                lineNumber: 25,
                                columnNumber: 54
                            }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                type: "button",
                                disabled: true,
                                title: "Chức năng đặt xe đang được hoàn thiện",
                                className: "min-h-11 min-w-0 flex-1 cursor-not-allowed rounded-xl bg-[#087ea4] px-3 py-2 text-sm font-semibold text-white",
                                children: "Đặt ngay"
                            }, void 0, false, {
                                fileName: "[project]/src/components/catalog/catalog-card.tsx",
                                lineNumber: 25,
                                columnNumber: 277
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/catalog/catalog-card.tsx",
                        lineNumber: 23,
                        columnNumber: 7
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/components/catalog/catalog-card.tsx",
                lineNumber: 18,
                columnNumber: 5
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/src/components/catalog/catalog-card.tsx",
        lineNumber: 11,
        columnNumber: 10
    }, this);
}
}),
"[project]/src/components/catalog/inquiry-form.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "InquiryForm",
    ()=>InquiryForm
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$react$2d$fontawesome$2f$dist$2f$index$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/@fortawesome/react-fontawesome/dist/index.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$free$2d$solid$2d$svg$2d$icons$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/@fortawesome/free-solid-svg-icons/index.mjs [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$notification$2d$service$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/notification-service.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$messages$2f$inquiry$2e$json$2e5b$json$5d2e$cjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/messages/inquiry.json.[json].cjs [app-ssr] (ecmascript)");
"use client";
;
;
;
;
;
;
const text = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$messages$2f$inquiry$2e$json$2e5b$json$5d2e$cjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"].vi;
const inputClass = "mt-2 h-12 w-full rounded-xl border border-transparent bg-[#e9f5ff] px-4 text-sm text-[#123c50] outline-none focus:border-[#087ea4] focus:ring-2 focus:ring-[#087ea4]/20 disabled:opacity-60";
function InquiryForm({ categories, hotline }) {
    const [busy, setBusy] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    const [pending, setPending] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [error, setError] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("");
    const [interest, setInterest] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("");
    const [specificInterest, setSpecificInterest] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("");
    const lock = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(false);
    const form = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(null);
    const urlSelectionApplied = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(false);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        function choose(categoryCode, modelName) {
            if (busy || pending || typeof categoryCode !== "string" || typeof modelName !== "string") return;
            const category = categories.find((item)=>item.code === categoryCode);
            const name = modelName.trim().slice(0, 120);
            if (!category || !name) return;
            const value = `${category.name} - ${name}`.slice(0, 200);
            setSpecificInterest(value);
            setInterest(value);
        }
        if (!urlSelectionApplied.current && categories.length > 0) {
            const params = new URLSearchParams(window.location.search);
            choose(params.get("inquiryCategory"), params.get("inquiryModel"));
            urlSelectionApplied.current = true;
        }
        function handleSelection(event) {
            const detail = event.detail;
            choose(detail?.categoryCode, detail?.modelName);
        }
        window.addEventListener("sangrental:inquiry-selection", handleSelection);
        return ()=>window.removeEventListener("sangrental:inquiry-selection", handleSelection);
    }, [
        categories,
        busy,
        pending
    ]);
    async function send(data) {
        if (lock.current) return;
        lock.current = true;
        setBusy(true);
        setError("");
        try {
            const response = await fetch("/api/inquiry-submit", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(data)
            });
            if (response.ok) {
                setPending(null);
                setInterest("");
                setSpecificInterest("");
                form.current?.reset();
                await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$notification$2d$service$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["NotificationService"].success("ready");
            } else if ([
                400,
                413,
                422
            ].includes(response.status)) {
                setPending(null);
                setError(text.invalid);
            } else {
                setPending(data);
                setError(text.pending);
            }
        } catch  {
            setPending(data);
            setError(text.pending);
        } finally{
            lock.current = false;
            setBusy(false);
        }
    }
    function submit(event) {
        event.preventDefault();
        if (pending || busy) return;
        const data = new FormData(event.currentTarget);
        const value = (key)=>String(data.get(key) ?? "").trim();
        void send({
            id: crypto.randomUUID(),
            customerName: value("customerName"),
            phone: value("phone"),
            vehicleInterest: value("vehicleInterest"),
            pickupLocation: value("pickupLocation"),
            note: value("note")
        });
    }
    const disabled = busy || pending !== null;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
        id: "tu-van",
        className: "bg-[#f5faff] px-4 py-8 sm:px-8 sm:py-12 lg:px-12",
        "aria-labelledby": "inquiry-title",
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: "mx-auto grid max-w-7xl overflow-hidden rounded-3xl bg-white shadow-xl lg:grid-cols-[0.85fr_1.15fr]",
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "flex flex-col justify-center bg-gradient-to-br from-[#087ea4] to-[#087e88] p-4 text-white sm:p-8 lg:p-12",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                            className: "mb-4 inline-flex w-fit items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$react$2d$fontawesome$2f$dist$2f$index$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["FontAwesomeIcon"], {
                                    icon: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$free$2d$solid$2d$svg$2d$icons$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["faCommentDots"],
                                    "aria-hidden": "true"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/catalog/inquiry-form.tsx",
                                    lineNumber: 63,
                                    columnNumber: 244
                                }, this),
                                " SangRental"
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/catalog/inquiry-form.tsx",
                            lineNumber: 63,
                            columnNumber: 127
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                            id: "inquiry-title",
                            className: "text-2xl font-bold leading-tight sm:text-4xl",
                            children: text.title
                        }, void 0, false, {
                            fileName: "[project]/src/components/catalog/inquiry-form.tsx",
                            lineNumber: 63,
                            columnNumber: 321
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                            className: "mt-5 max-w-md leading-7 text-white/90",
                            children: text.description
                        }, void 0, false, {
                            fileName: "[project]/src/components/catalog/inquiry-form.tsx",
                            lineNumber: 63,
                            columnNumber: 418
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                            className: "mt-6 border-t border-white/25 pt-5 text-sm text-white/90",
                            children: text.notice
                        }, void 0, false, {
                            fileName: "[project]/src/components/catalog/inquiry-form.tsx",
                            lineNumber: 63,
                            columnNumber: 493
                        }, this),
                        hotline && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                            className: "mt-6 inline-flex items-center gap-3 text-lg font-semibold",
                            href: `tel:${hotline}`,
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$react$2d$fontawesome$2f$dist$2f$index$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["FontAwesomeIcon"], {
                                    icon: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$free$2d$solid$2d$svg$2d$icons$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["faHeadset"],
                                    "aria-hidden": "true"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/catalog/inquiry-form.tsx",
                                    lineNumber: 63,
                                    columnNumber: 691
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "block text-xs font-normal",
                                            children: text.hotline
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/catalog/inquiry-form.tsx",
                                            lineNumber: 63,
                                            columnNumber: 752
                                        }, this),
                                        hotline
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/components/catalog/inquiry-form.tsx",
                                    lineNumber: 63,
                                    columnNumber: 746
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/catalog/inquiry-form.tsx",
                            lineNumber: 63,
                            columnNumber: 594
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/components/catalog/inquiry-form.tsx",
                    lineNumber: 63,
                    columnNumber: 5
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("form", {
                    ref: form,
                    onSubmit: submit,
                    className: "grid min-w-0 gap-4 p-4 sm:grid-cols-2 sm:p-8 lg:p-12",
                    "aria-busy": busy,
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                            className: "text-sm font-semibold",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$react$2d$fontawesome$2f$dist$2f$index$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["FontAwesomeIcon"], {
                                    icon: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$free$2d$solid$2d$svg$2d$icons$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["faUser"],
                                    "aria-hidden": "true",
                                    className: "mr-2 text-[#087ea4]"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/catalog/inquiry-form.tsx",
                                    lineNumber: 65,
                                    columnNumber: 48
                                }, this),
                                text.name,
                                " *",
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                    name: "customerName",
                                    required: true,
                                    minLength: 2,
                                    maxLength: 150,
                                    autoComplete: "name",
                                    disabled: disabled,
                                    className: inputClass
                                }, void 0, false, {
                                    fileName: "[project]/src/components/catalog/inquiry-form.tsx",
                                    lineNumber: 65,
                                    columnNumber: 145
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/catalog/inquiry-form.tsx",
                            lineNumber: 65,
                            columnNumber: 7
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                            className: "text-sm font-semibold",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$react$2d$fontawesome$2f$dist$2f$index$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["FontAwesomeIcon"], {
                                    icon: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$free$2d$solid$2d$svg$2d$icons$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["faPhone"],
                                    "aria-hidden": "true",
                                    className: "mr-2 text-[#087ea4]"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/catalog/inquiry-form.tsx",
                                    lineNumber: 66,
                                    columnNumber: 48
                                }, this),
                                text.phone,
                                " *",
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                    name: "phone",
                                    type: "tel",
                                    required: true,
                                    minLength: 8,
                                    maxLength: 25,
                                    pattern: "\\+?[0-9 ()-]{8,25}",
                                    autoComplete: "tel",
                                    disabled: disabled,
                                    className: inputClass
                                }, void 0, false, {
                                    fileName: "[project]/src/components/catalog/inquiry-form.tsx",
                                    lineNumber: 66,
                                    columnNumber: 147
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/catalog/inquiry-form.tsx",
                            lineNumber: 66,
                            columnNumber: 7
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                            className: "text-sm font-semibold",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$react$2d$fontawesome$2f$dist$2f$index$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["FontAwesomeIcon"], {
                                    icon: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$free$2d$solid$2d$svg$2d$icons$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["faMotorcycle"],
                                    "aria-hidden": "true",
                                    className: "mr-2 text-[#087ea4]"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/catalog/inquiry-form.tsx",
                                    lineNumber: 67,
                                    columnNumber: 48
                                }, this),
                                text.vehicle,
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("select", {
                                    name: "vehicleInterest",
                                    value: interest,
                                    onChange: (event)=>setInterest(event.target.value),
                                    disabled: disabled,
                                    className: inputClass,
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                            value: "",
                                            children: text.choose
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/catalog/inquiry-form.tsx",
                                            lineNumber: 67,
                                            columnNumber: 295
                                        }, this),
                                        specificInterest && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                            value: specificInterest,
                                            children: specificInterest
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/catalog/inquiry-form.tsx",
                                            lineNumber: 67,
                                            columnNumber: 355
                                        }, this),
                                        categories.map((c)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                                value: c.name,
                                                children: c.name
                                            }, c.code, false, {
                                                fileName: "[project]/src/components/catalog/inquiry-form.tsx",
                                                lineNumber: 67,
                                                columnNumber: 437
                                            }, this))
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/components/catalog/inquiry-form.tsx",
                                    lineNumber: 67,
                                    columnNumber: 152
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/catalog/inquiry-form.tsx",
                            lineNumber: 67,
                            columnNumber: 7
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                            className: "text-sm font-semibold",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$react$2d$fontawesome$2f$dist$2f$index$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["FontAwesomeIcon"], {
                                    icon: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$free$2d$solid$2d$svg$2d$icons$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["faLocationDot"],
                                    "aria-hidden": "true",
                                    className: "mr-2 text-[#087ea4]"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/catalog/inquiry-form.tsx",
                                    lineNumber: 68,
                                    columnNumber: 48
                                }, this),
                                text.pickup,
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                    name: "pickupLocation",
                                    maxLength: 500,
                                    disabled: disabled,
                                    className: inputClass
                                }, void 0, false, {
                                    fileName: "[project]/src/components/catalog/inquiry-form.tsx",
                                    lineNumber: 68,
                                    columnNumber: 152
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/catalog/inquiry-form.tsx",
                            lineNumber: 68,
                            columnNumber: 7
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                            className: "text-sm font-semibold sm:col-span-2",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$react$2d$fontawesome$2f$dist$2f$index$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["FontAwesomeIcon"], {
                                    icon: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$free$2d$solid$2d$svg$2d$icons$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["faCommentDots"],
                                    "aria-hidden": "true",
                                    className: "mr-2 text-[#087ea4]"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/catalog/inquiry-form.tsx",
                                    lineNumber: 69,
                                    columnNumber: 62
                                }, this),
                                text.note,
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("textarea", {
                                    name: "note",
                                    maxLength: 1000,
                                    rows: 3,
                                    disabled: disabled,
                                    className: `${inputClass} h-auto py-3`
                                }, void 0, false, {
                                    fileName: "[project]/src/components/catalog/inquiry-form.tsx",
                                    lineNumber: 69,
                                    columnNumber: 164
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/catalog/inquiry-form.tsx",
                            lineNumber: 69,
                            columnNumber: 7
                        }, this),
                        error && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                            role: "alert",
                            className: "text-sm text-red-700 sm:col-span-2",
                            children: error
                        }, void 0, false, {
                            fileName: "[project]/src/components/catalog/inquiry-form.tsx",
                            lineNumber: 70,
                            columnNumber: 17
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                            type: pending ? "button" : "submit",
                            disabled: busy,
                            onClick: pending ? ()=>void send(pending) : undefined,
                            className: "inline-flex h-12 items-center justify-center gap-3 rounded-xl bg-[#087ea4] px-5 font-bold text-white hover:bg-[#066b8c] disabled:opacity-60 sm:col-span-2",
                            children: [
                                busy ? text.sending : pending ? text.retry : text.send,
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$react$2d$fontawesome$2f$dist$2f$index$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["FontAwesomeIcon"], {
                                    icon: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$free$2d$solid$2d$svg$2d$icons$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["faArrowRight"],
                                    "aria-hidden": "true"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/catalog/inquiry-form.tsx",
                                    lineNumber: 71,
                                    columnNumber: 347
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/catalog/inquiry-form.tsx",
                            lineNumber: 71,
                            columnNumber: 7
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/components/catalog/inquiry-form.tsx",
                    lineNumber: 64,
                    columnNumber: 5
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/src/components/catalog/inquiry-form.tsx",
            lineNumber: 62,
            columnNumber: 124
        }, this)
    }, void 0, false, {
        fileName: "[project]/src/components/catalog/inquiry-form.tsx",
        lineNumber: 62,
        columnNumber: 10
    }, this);
}
}),
"[project]/src/components/catalog/inquiry-link.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "InquiryLink",
    ()=>InquiryLink
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$messages$2f$pricing$2e$json$2e5b$json$5d2e$cjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/messages/pricing.json.[json].cjs [app-ssr] (ecmascript)");
"use client";
;
;
function InquiryLink({ categoryCode, modelName }) {
    const params = new URLSearchParams({
        inquiryCategory: categoryCode,
        inquiryModel: modelName
    });
    const href = `/?${params.toString()}#tu-van`;
    function select(event) {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const section = document.getElementById("tu-van");
        if (!section) return;
        event.preventDefault();
        window.dispatchEvent(new CustomEvent("sangrental:inquiry-selection", {
            detail: {
                categoryCode,
                modelName
            }
        }));
        section.scrollIntoView({
            behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
            block: "start"
        });
    }
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
        href: href,
        onClick: select,
        className: "flex min-h-11 min-w-0 flex-1 items-center justify-center rounded-xl bg-[#d1ecff] px-3 py-2 text-center text-sm font-semibold text-[#123c50] hover:bg-[#b9e1fa] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087ea4]",
        children: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$messages$2f$pricing$2e$json$2e5b$json$5d2e$cjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"].vi.contact
    }, void 0, false, {
        fileName: "[project]/src/components/catalog/inquiry-link.tsx",
        lineNumber: 17,
        columnNumber: 10
    }, this);
}
}),
"[project]/src/components/home/customer-album.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "CustomerAlbum",
    ()=>CustomerAlbum
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$image$2d$component$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__Image__as__default$3e$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/image-component.js [app-ssr] (ecmascript) <export Image as default>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$react$2d$fontawesome$2f$dist$2f$index$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/@fortawesome/react-fontawesome/dist/index.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$free$2d$solid$2d$svg$2d$icons$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/@fortawesome/free-solid-svg-icons/index.mjs [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$messages$2f$album$2e$json$2e5b$json$5d2e$cjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/messages/album.json.[json].cjs [app-ssr] (ecmascript)");
"use client";
;
;
;
;
;
;
function CustomerAlbum({ photos, unavailable }) {
    const t = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$messages$2f$album$2e$json$2e5b$json$5d2e$cjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"].vi;
    const visiblePhotos = photos.slice(0, 10);
    const [selectedIndex, setSelectedIndex] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const openDialog = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useCallback"])((dialog)=>{
        if (dialog && !dialog.open) dialog.showModal();
    }, []);
    const movePhoto = (offset)=>setSelectedIndex((current)=>current === null ? null : (current + offset + visiblePhotos.length) % visiblePhotos.length);
    const columns = Array.from({
        length: 7
    }, ()=>[]);
    visiblePhotos.forEach((photo, index)=>columns[[
            0,
            1,
            2,
            2,
            3,
            3,
            4,
            5,
            5,
            6
        ][index]].push(photo));
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
        id: "album-khach-hang",
        className: "overflow-hidden border-t border-[#bfc8cd] bg-[#f7fafc] py-8 sm:py-12 lg:py-16",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "mx-auto flex max-w-[1440px] flex-col gap-6 px-4 sm:gap-8 sm:px-6",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "mx-auto flex max-w-2xl flex-col items-center gap-1 text-center",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "text-sm font-semibold text-[#005267]",
                                children: t.eyebrow
                            }, void 0, false, {
                                fileName: "[project]/src/components/home/customer-album.tsx",
                                lineNumber: 20,
                                columnNumber: 293
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                className: "text-3xl font-bold leading-10 text-[#181c1e]",
                                children: t.title
                            }, void 0, false, {
                                fileName: "[project]/src/components/home/customer-album.tsx",
                                lineNumber: 20,
                                columnNumber: 366
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "text-sm leading-[22px] text-[#3f484c]",
                                children: t.description
                            }, void 0, false, {
                                fileName: "[project]/src/components/home/customer-album.tsx",
                                lineNumber: 20,
                                columnNumber: 441
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/home/customer-album.tsx",
                        lineNumber: 20,
                        columnNumber: 213
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        children: photos.length ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "grid grid-cols-2 items-end gap-4 sm:grid-cols-4 lg:grid-cols-7",
                            children: columns.map((column, index)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: `flex flex-col gap-4 ${index === 1 ? "pb-2" : index === 4 ? "pb-4" : ""}`,
                                    children: column.map((photo, photoIndex)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("figure", {
                                            className: `relative overflow-hidden rounded-lg border border-[#bfc8cd] bg-[#f1f4f6] shadow-md ${photoIndex === 0 ? "aspect-[3/4]" : index === 3 ? "aspect-[5/4]" : "h-32"}`,
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                                    type: "button",
                                                    onClick: ()=>setSelectedIndex(visiblePhotos.findIndex((item)=>item.id === photo.id)),
                                                    "aria-label": `${t.viewPhoto}: ${photo.caption}`,
                                                    className: "absolute inset-0 w-full focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-white",
                                                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$image$2d$component$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__Image__as__default$3e$__["default"], {
                                                        src: `/media/customer-album/${photo.id}`,
                                                        alt: "",
                                                        fill: true,
                                                        unoptimized: true,
                                                        sizes: "(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 15vw",
                                                        className: "object-cover"
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/components/home/customer-album.tsx",
                                                        lineNumber: 20,
                                                        columnNumber: 1272
                                                    }, this)
                                                }, void 0, false, {
                                                    fileName: "[project]/src/components/home/customer-album.tsx",
                                                    lineNumber: 20,
                                                    columnNumber: 988
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("figcaption", {
                                                    className: "pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#2d3133] to-transparent p-2 pt-4 text-xs text-[#eef1f3]",
                                                    children: photo.caption
                                                }, void 0, false, {
                                                    fileName: "[project]/src/components/home/customer-album.tsx",
                                                    lineNumber: 20,
                                                    columnNumber: 1445
                                                }, this)
                                            ]
                                        }, photo.id, true, {
                                            fileName: "[project]/src/components/home/customer-album.tsx",
                                            lineNumber: 20,
                                            columnNumber: 791
                                        }, this))
                                }, index, false, {
                                    fileName: "[project]/src/components/home/customer-album.tsx",
                                    lineNumber: 20,
                                    columnNumber: 653
                                }, this))
                        }, void 0, false, {
                            fileName: "[project]/src/components/home/customer-album.tsx",
                            lineNumber: 20,
                            columnNumber: 541
                        }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                            className: "pb-8 text-center text-sm text-[#3f484c]",
                            children: unavailable ? t.unavailable : t.empty
                        }, void 0, false, {
                            fileName: "[project]/src/components/home/customer-album.tsx",
                            lineNumber: 20,
                            columnNumber: 1652
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/src/components/home/customer-album.tsx",
                        lineNumber: 20,
                        columnNumber: 519
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/components/home/customer-album.tsx",
                lineNumber: 20,
                columnNumber: 131
            }, this),
            selectedIndex !== null && visiblePhotos[selectedIndex] && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("dialog", {
                ref: openDialog,
                "aria-label": t.viewerTitle,
                onClose: ()=>setSelectedIndex(null),
                onClick: (event)=>{
                    if (event.target === event.currentTarget) event.currentTarget.close();
                },
                onKeyDown: (event)=>{
                    if (event.key === "ArrowLeft") {
                        event.preventDefault();
                        movePhoto(-1);
                    }
                    if (event.key === "ArrowRight") {
                        event.preventDefault();
                        movePhoto(1);
                    }
                },
                className: "fixed inset-0 m-auto h-dvh max-h-none w-screen max-w-none bg-transparent p-0 text-white backdrop:bg-black/85",
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "pointer-events-none flex h-full w-full items-center justify-center p-4 sm:p-8",
                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "pointer-events-auto relative flex max-h-full w-full max-w-5xl flex-col items-center gap-3",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                type: "button",
                                autoFocus: true,
                                onClick: ()=>setSelectedIndex(null),
                                "aria-label": t.closeViewer,
                                className: "absolute right-0 top-0 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-black/70 text-white hover:bg-black focus-visible:outline-2 focus-visible:outline-white",
                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$react$2d$fontawesome$2f$dist$2f$index$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["FontAwesomeIcon"], {
                                    icon: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$free$2d$solid$2d$svg$2d$icons$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["faXmark"],
                                    "aria-hidden": "true"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/home/customer-album.tsx",
                                    lineNumber: 20,
                                    columnNumber: 2791
                                }, this)
                            }, void 0, false, {
                                fileName: "[project]/src/components/home/customer-album.tsx",
                                lineNumber: 20,
                                columnNumber: 2507
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "relative h-[75dvh] w-full",
                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$image$2d$component$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__Image__as__default$3e$__["default"], {
                                    src: `/media/customer-album/${visiblePhotos[selectedIndex].id}`,
                                    alt: visiblePhotos[selectedIndex].caption,
                                    fill: true,
                                    unoptimized: true,
                                    sizes: "100vw",
                                    className: "object-contain"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/home/customer-album.tsx",
                                    lineNumber: 20,
                                    columnNumber: 2896
                                }, this)
                            }, void 0, false, {
                                fileName: "[project]/src/components/home/customer-album.tsx",
                                lineNumber: 20,
                                columnNumber: 2853
                            }, this),
                            visiblePhotos.length > 1 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                        type: "button",
                                        onClick: ()=>movePhoto(-1),
                                        "aria-label": t.previousPhoto,
                                        className: "absolute left-0 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/70 text-white hover:bg-black focus-visible:outline-2 focus-visible:outline-white",
                                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$react$2d$fontawesome$2f$dist$2f$index$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["FontAwesomeIcon"], {
                                            icon: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$free$2d$solid$2d$svg$2d$icons$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["faArrowLeft"],
                                            "aria-hidden": "true"
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/home/customer-album.tsx",
                                            lineNumber: 20,
                                            columnNumber: 3388
                                        }, this)
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/home/customer-album.tsx",
                                        lineNumber: 20,
                                        columnNumber: 3108
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                        type: "button",
                                        onClick: ()=>movePhoto(1),
                                        "aria-label": t.nextPhoto,
                                        className: "absolute right-0 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/70 text-white hover:bg-black focus-visible:outline-2 focus-visible:outline-white",
                                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$react$2d$fontawesome$2f$dist$2f$index$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["FontAwesomeIcon"], {
                                            icon: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$free$2d$solid$2d$svg$2d$icons$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["faArrowRight"],
                                            "aria-hidden": "true"
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/home/customer-album.tsx",
                                            lineNumber: 20,
                                            columnNumber: 3730
                                        }, this)
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/home/customer-album.tsx",
                                        lineNumber: 20,
                                        columnNumber: 3454
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/home/customer-album.tsx",
                                lineNumber: 20,
                                columnNumber: 3106
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "text-center text-sm",
                                "aria-live": "polite",
                                children: [
                                    visiblePhotos[selectedIndex].caption,
                                    " ? ",
                                    selectedIndex + 1,
                                    "/",
                                    visiblePhotos.length
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/home/customer-album.tsx",
                                lineNumber: 20,
                                columnNumber: 3801
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/home/customer-album.tsx",
                        lineNumber: 20,
                        columnNumber: 2400
                    }, this)
                }, void 0, false, {
                    fileName: "[project]/src/components/home/customer-album.tsx",
                    lineNumber: 20,
                    columnNumber: 2305
                }, this)
            }, void 0, false, {
                fileName: "[project]/src/components/home/customer-album.tsx",
                lineNumber: 20,
                columnNumber: 1822
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/src/components/home/customer-album.tsx",
        lineNumber: 20,
        columnNumber: 10
    }, this);
}
}),
"[project]/src/components/home/customer-reviews.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "CustomerReviews",
    ()=>CustomerReviews
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$image$2d$component$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__Image__as__default$3e$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/image-component.js [app-ssr] (ecmascript) <export Image as default>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$react$2d$fontawesome$2f$dist$2f$index$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/@fortawesome/react-fontawesome/dist/index.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$free$2d$solid$2d$svg$2d$icons$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/@fortawesome/free-solid-svg-icons/index.mjs [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$messages$2f$album$2e$json$2e5b$json$5d2e$cjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/messages/album.json.[json].cjs [app-ssr] (ecmascript)");
"use client";
;
;
;
;
;
;
function CustomerReviews({ reviews, unavailable }) {
    const t = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$messages$2f$album$2e$json$2e5b$json$5d2e$cjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"].vi;
    const track = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(null);
    const [interacting, setInteracting] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    const [overflowing, setOverflowing] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        const element = track.current;
        if (!element) return;
        const update = ()=>setOverflowing(element.scrollWidth > element.clientWidth + 1);
        const observer = new ResizeObserver(update);
        observer.observe(element);
        update();
        return ()=>observer.disconnect();
    }, [
        reviews.length
    ]);
    function moveReview(direction) {
        const element = track.current;
        const card = element?.querySelector("article");
        if (!element || !card) return;
        const end = element.scrollWidth - element.clientWidth;
        const atBoundary = direction === 1 ? element.scrollLeft >= end - 2 : element.scrollLeft <= 2;
        const gap = Number.parseFloat(window.getComputedStyle(element).columnGap) || 0;
        element.scrollTo({
            left: atBoundary ? direction === 1 ? 0 : end : element.scrollLeft + direction * (card.offsetWidth + gap),
            behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
        });
    }
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        if (interacting || reviews.length < 2) return;
        const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
        const timer = window.setInterval(()=>{
            const element = track.current;
            if (!element || motion.matches || document.hidden || element.scrollWidth <= element.clientWidth + 1) return;
            const bounds = element.getBoundingClientRect();
            if (bounds.bottom <= 0 || bounds.top >= window.innerHeight) return;
            const card = element.querySelector("article");
            if (!card) return;
            const gap = Number.parseFloat(window.getComputedStyle(element).columnGap) || 0;
            const atEnd = element.scrollLeft >= element.scrollWidth - element.clientWidth - 2;
            element.scrollTo({
                left: atEnd ? 0 : element.scrollLeft + card.offsetWidth + gap,
                behavior: "smooth"
            });
        }, 5000);
        return ()=>window.clearInterval(timer);
    }, [
        interacting,
        reviews.length
    ]);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
        id: "danh-gia",
        className: "relative overflow-hidden border-t border-[#d7e8e9] bg-[#f3f9f9] py-10 sm:py-14 lg:py-16",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                "aria-hidden": "true",
                className: "pointer-events-none absolute -right-32 -top-64 h-96 w-96 rounded-full border border-[#acd3d4] bg-[#e7f4f3] sm:h-[32rem] sm:w-[32rem]"
            }, void 0, false, {
                fileName: "[project]/src/components/home/customer-reviews.tsx",
                lineNumber: 58,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                "aria-hidden": "true",
                className: "pointer-events-none absolute -bottom-64 -left-48 h-80 w-80 rounded-full border border-[#acd3d4] bg-[#eaf6f5]"
            }, void 0, false, {
                fileName: "[project]/src/components/home/customer-reviews.tsx",
                lineNumber: 59,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "relative mx-auto flex max-w-7xl flex-col gap-7 px-4 sm:gap-10 sm:px-6",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "flex flex-wrap items-end justify-between gap-5",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                        className: "inline-flex items-center gap-2 rounded-full border border-[#b7d9dc] bg-[#eaf6f7] px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[#146676]",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$react$2d$fontawesome$2f$dist$2f$index$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["FontAwesomeIcon"], {
                                                icon: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$free$2d$solid$2d$svg$2d$icons$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["faCommentDots"],
                                                "aria-hidden": "true"
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/home/customer-reviews.tsx",
                                                lineNumber: 63,
                                                columnNumber: 180
                                            }, this),
                                            t.reviewEyebrow
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/components/home/customer-reviews.tsx",
                                        lineNumber: 63,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                        className: "mt-4 text-3xl font-bold leading-tight text-[#101f30] sm:text-4xl",
                                        children: t.reviewTitle
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/home/customer-reviews.tsx",
                                        lineNumber: 64,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                        className: "mt-2 text-sm text-[#526273] sm:text-base",
                                        children: t.reviewDescription
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/home/customer-reviews.tsx",
                                        lineNumber: 65,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/home/customer-reviews.tsx",
                                lineNumber: 62,
                                columnNumber: 11
                            }, this),
                            reviews.length > 1 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "flex gap-3",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                        type: "button",
                                        onClick: ()=>moveReview(-1),
                                        disabled: !overflowing,
                                        "aria-label": t.previousReview,
                                        "aria-controls": "customer-review-track",
                                        className: "flex h-11 w-11 items-center justify-center rounded-xl border border-[#b7d4d6] text-[#176b78] transition-colors hover:bg-[#e2f2f2] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005267]",
                                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$react$2d$fontawesome$2f$dist$2f$index$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["FontAwesomeIcon"], {
                                            icon: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$free$2d$solid$2d$svg$2d$icons$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["faArrowLeft"],
                                            "aria-hidden": "true"
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/home/customer-reviews.tsx",
                                            lineNumber: 68,
                                            columnNumber: 407
                                        }, this)
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/home/customer-reviews.tsx",
                                        lineNumber: 68,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                        type: "button",
                                        onClick: ()=>moveReview(1),
                                        disabled: !overflowing,
                                        "aria-label": t.nextReview,
                                        "aria-controls": "customer-review-track",
                                        className: "flex h-11 w-11 items-center justify-center rounded-xl bg-[#176b78] text-white transition-colors hover:bg-[#0f5360] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005267]",
                                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$react$2d$fontawesome$2f$dist$2f$index$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["FontAwesomeIcon"], {
                                            icon: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$free$2d$solid$2d$svg$2d$icons$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["faArrowRight"],
                                            "aria-hidden": "true"
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/home/customer-reviews.tsx",
                                            lineNumber: 69,
                                            columnNumber: 387
                                        }, this)
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/home/customer-reviews.tsx",
                                        lineNumber: 69,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/home/customer-reviews.tsx",
                                lineNumber: 67,
                                columnNumber: 34
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/home/customer-reviews.tsx",
                        lineNumber: 61,
                        columnNumber: 9
                    }, this),
                    reviews.length ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        id: "customer-review-track",
                        ref: track,
                        role: "region",
                        "aria-label": t.reviewTitle,
                        tabIndex: 0,
                        onMouseEnter: ()=>setInteracting(true),
                        onMouseLeave: ()=>setInteracting(false),
                        onFocus: ()=>setInteracting(true),
                        onBlur: ()=>setInteracting(false),
                        onTouchStart: ()=>setInteracting(true),
                        onTouchEnd: ()=>setInteracting(false),
                        onTouchCancel: ()=>setInteracting(false),
                        className: "flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005267] sm:gap-6",
                        children: reviews.map((review)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("article", {
                                className: "flex min-h-64 min-w-0 shrink-0 basis-full snap-start flex-col rounded-2xl border border-[#c9dddf] bg-white p-5 shadow-[0_8px_18px_rgba(18,60,80,0.1)] sm:basis-[calc((100%-1.5rem)/2)] sm:p-6 lg:basis-[calc((100%-3rem)/3)]",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "flex items-start justify-between gap-3",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                "aria-label": `${review.rating} ${t.reviewStars}`,
                                                className: "flex items-center gap-1 text-[#db9b24]",
                                                children: [
                                                    Array.from({
                                                        length: review.rating
                                                    }, (_, index)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$react$2d$fontawesome$2f$dist$2f$index$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["FontAwesomeIcon"], {
                                                            icon: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$free$2d$solid$2d$svg$2d$icons$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["faStar"],
                                                            "aria-hidden": "true"
                                                        }, index, false, {
                                                            fileName: "[project]/src/components/home/customer-reviews.tsx",
                                                            lineNumber: 74,
                                                            columnNumber: 227
                                                        }, this)),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                        "aria-hidden": "true",
                                                        className: "ml-2 text-sm font-semibold text-[#334252]",
                                                        children: review.rating.toFixed(1)
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/components/home/customer-reviews.tsx",
                                                        lineNumber: 74,
                                                        columnNumber: 293
                                                    }, this)
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/src/components/home/customer-reviews.tsx",
                                                lineNumber: 74,
                                                columnNumber: 69
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$react$2d$fontawesome$2f$dist$2f$index$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["FontAwesomeIcon"], {
                                                icon: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$free$2d$solid$2d$svg$2d$icons$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["faQuoteRight"],
                                                "aria-hidden": "true",
                                                className: "text-3xl text-[#d4e8e9]"
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/home/customer-reviews.tsx",
                                                lineNumber: 74,
                                                columnNumber: 411
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/components/home/customer-reviews.tsx",
                                        lineNumber: 74,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                        className: "mt-4 flex-1 whitespace-pre-wrap break-words text-sm leading-6 text-[#344454] sm:text-base",
                                        children: review.content
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/home/customer-reviews.tsx",
                                        lineNumber: 75,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "mt-6 flex items-center gap-3",
                                        children: [
                                            review.hasAvatar && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$image$2d$component$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__$3c$export__Image__as__default$3e$__["default"], {
                                                src: `/media/customer-review/${review.id}`,
                                                alt: "",
                                                width: 48,
                                                height: 48,
                                                unoptimized: true,
                                                className: "h-12 w-12 shrink-0 rounded-full object-cover"
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/home/customer-reviews.tsx",
                                                lineNumber: 76,
                                                columnNumber: 80
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                className: "min-w-0 break-words font-semibold text-[#145264]",
                                                children: review.customerName
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/home/customer-reviews.tsx",
                                                lineNumber: 76,
                                                columnNumber: 233
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/components/home/customer-reviews.tsx",
                                        lineNumber: 76,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, review.id, true, {
                                fileName: "[project]/src/components/home/customer-reviews.tsx",
                                lineNumber: 73,
                                columnNumber: 34
                            }, this))
                    }, void 0, false, {
                        fileName: "[project]/src/components/home/customer-reviews.tsx",
                        lineNumber: 72,
                        columnNumber: 27
                    }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "rounded-2xl border border-[#c9dddf] bg-white p-8 text-center text-sm text-[#3f484c]",
                        children: unavailable ? t.reviewUnavailable : t.reviewEmpty
                    }, void 0, false, {
                        fileName: "[project]/src/components/home/customer-reviews.tsx",
                        lineNumber: 78,
                        columnNumber: 18
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/components/home/customer-reviews.tsx",
                lineNumber: 60,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/src/components/home/customer-reviews.tsx",
        lineNumber: 57,
        columnNumber: 5
    }, this);
}
}),
"[project]/src/components/home/floating-contact.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "FloatingContact",
    ()=>FloatingContact
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$react$2d$fontawesome$2f$dist$2f$index$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/@fortawesome/react-fontawesome/dist/index.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$free$2d$solid$2d$svg$2d$icons$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/@fortawesome/free-solid-svg-icons/index.mjs [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$messages$2f$floating$2d$contact$2e$json$2e5b$json$5d2e$cjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/messages/floating-contact.json.[json].cjs [app-ssr] (ecmascript)");
"use client";
;
;
;
;
;
function FloatingContact({ hotline, zaloUrl }) {
    const t = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$messages$2f$floating$2d$contact$2e$json$2e5b$json$5d2e$cjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"].vi;
    const [showTop, setShowTop] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    const returning = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(false);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        let previous = Math.max(0, window.scrollY);
        const onScroll = ()=>{
            const root = document.documentElement;
            const current = Math.min(Math.max(0, root.scrollHeight - root.clientHeight), Math.max(0, window.scrollY));
            if (returning.current) {
                setShowTop(false);
                returning.current = current > 100;
            } else if (current !== previous || current <= 100) {
                setShowTop(current > 100 && current < previous);
            }
            previous = current;
        };
        const onPageShow = ()=>{
            previous = Math.max(0, window.scrollY);
            returning.current = false;
            setShowTop(false);
        };
        const onGesture = ()=>{
            returning.current = false;
        };
        window.addEventListener("scroll", onScroll, {
            passive: true
        });
        window.addEventListener("pageshow", onPageShow);
        for (const event of [
            "wheel",
            "touchstart",
            "keydown",
            "pointerdown"
        ])window.addEventListener(event, onGesture, {
            passive: true
        });
        return ()=>{
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("pageshow", onPageShow);
            for (const event of [
                "wheel",
                "touchstart",
                "keydown",
                "pointerdown"
            ])window.removeEventListener(event, onGesture);
        };
    }, []);
    const backToTop = ()=>{
        returning.current = true;
        setShowTop(false);
        window.scrollTo({
            top: 0,
            behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"
        });
    };
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Fragment"], {
        children: [
            (zaloUrl || hotline) && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "fixed right-[max(8px,env(safe-area-inset-right))] bottom-[max(120px,20vh)] z-30 flex flex-col items-end gap-2",
                children: [
                    zaloUrl && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                        href: zaloUrl,
                        target: "_blank",
                        rel: "noopener noreferrer",
                        "aria-label": t.zalo,
                        title: t.zalo,
                        className: "flex h-[50px] w-[50px] items-center justify-center rounded-full bg-[#0068ff] shadow-[0_4px_12px_rgba(0,0,0,.2)] transition-transform hover:-translate-x-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005267] motion-reduce:transition-none",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                            "aria-hidden": "true",
                            className: "flex h-9 w-9 items-center justify-center rounded-full bg-white text-xs font-bold text-[#0068ff]",
                            children: "Zalo"
                        }, void 0, false, {
                            fileName: "[project]/src/components/home/floating-contact.tsx",
                            lineNumber: 45,
                            columnNumber: 397
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/src/components/home/floating-contact.tsx",
                        lineNumber: 45,
                        columnNumber: 19
                    }, this),
                    hotline && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                        href: `tel:${hotline}`,
                        "aria-label": `${t.phone}: ${hotline}`,
                        title: `${t.phone}: ${hotline}`,
                        className: "flex h-[50px] w-[50px] items-center justify-center rounded-full bg-[#25c16f] text-white shadow-[0_4px_12px_rgba(0,0,0,.2)] transition-transform hover:-translate-x-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005267] motion-reduce:transition-none",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$react$2d$fontawesome$2f$dist$2f$index$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["FontAwesomeIcon"], {
                            icon: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$free$2d$solid$2d$svg$2d$icons$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["faPhone"],
                            "aria-hidden": "true",
                            className: "h-5 w-5"
                        }, void 0, false, {
                            fileName: "[project]/src/components/home/floating-contact.tsx",
                            lineNumber: 46,
                            columnNumber: 411
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/src/components/home/floating-contact.tsx",
                        lineNumber: 46,
                        columnNumber: 19
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/components/home/floating-contact.tsx",
                lineNumber: 44,
                columnNumber: 30
            }, this),
            showTop && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                type: "button",
                onClick: backToTop,
                "aria-label": t.backToTop,
                title: t.backToTop,
                className: "fixed right-[max(20px,env(safe-area-inset-right))] bottom-[calc(24px+env(safe-area-inset-bottom))] z-30 flex h-12 w-12 items-center justify-center rounded-full text-black transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087e78] motion-reduce:transition-none",
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                    className: "flex h-10 w-10 items-center justify-center rounded-full border-2 border-current bg-transparent",
                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$react$2d$fontawesome$2f$dist$2f$index$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["FontAwesomeIcon"], {
                        icon: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$free$2d$solid$2d$svg$2d$icons$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["faArrowUp"],
                        "aria-hidden": "true",
                        className: "h-5 w-5"
                    }, void 0, false, {
                        fileName: "[project]/src/components/home/floating-contact.tsx",
                        lineNumber: 48,
                        columnNumber: 554
                    }, this)
                }, void 0, false, {
                    fileName: "[project]/src/components/home/floating-contact.tsx",
                    lineNumber: 48,
                    columnNumber: 441
                }, this)
            }, void 0, false, {
                fileName: "[project]/src/components/home/floating-contact.tsx",
                lineNumber: 48,
                columnNumber: 17
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/src/components/home/floating-contact.tsx",
        lineNumber: 43,
        columnNumber: 10
    }, this);
}
}),
"[project]/src/components/home/home-fleet.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "HomeFleet",
    ()=>HomeFleet
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$catalog$2f$catalog$2d$card$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/catalog/catalog-card.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$messages$2f$home$2d$hero$2e$json$2e5b$json$5d2e$cjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/messages/home-hero.json.[json].cjs [app-ssr] (ecmascript)");
"use client";
;
;
;
;
;
function HomeFleet({ models, unavailable }) {
    const [family, setFamily] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("all");
    const filtered = family === "all" ? models : models.filter((model)=>model.family === family);
    const t = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$messages$2f$home$2d$hero$2e$json$2e5b$json$5d2e$cjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"].vi;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
        id: "doi-xe",
        className: "bg-[#f7fafc] py-8 sm:py-12 lg:py-16",
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: "mx-auto max-w-7xl px-4 sm:px-6",
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "flex flex-wrap items-end justify-between gap-4",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                    className: "text-sm font-semibold text-[#005267]",
                                    children: t.fleetEyebrow
                                }, void 0, false, {
                                    fileName: "[project]/src/components/home/home-fleet.tsx",
                                    lineNumber: 11,
                                    columnNumber: 195
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                    className: "mt-1 text-[32px] font-bold leading-10 text-[#181c1e]",
                                    children: t.fleetTitle
                                }, void 0, false, {
                                    fileName: "[project]/src/components/home/home-fleet.tsx",
                                    lineNumber: 11,
                                    columnNumber: 267
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                    className: "mt-1 text-sm text-[#3f484c]",
                                    children: t.fleetDescription
                                }, void 0, false, {
                                    fileName: "[project]/src/components/home/home-fleet.tsx",
                                    lineNumber: 11,
                                    columnNumber: 355
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/home/home-fleet.tsx",
                            lineNumber: 11,
                            columnNumber: 190
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "grid w-full grid-cols-3 gap-1 rounded-full sm:flex sm:w-auto sm:flex-wrap border border-[#bfc8cd] bg-white p-1",
                            children: [
                                [
                                    "all",
                                    t.filterAll
                                ],
                                [
                                    "Motorcycle",
                                    t.motorcycle
                                ],
                                [
                                    "Car",
                                    t.car
                                ]
                            ].map(([value, label])=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                    type: "button",
                                    "aria-pressed": family === value,
                                    onClick: ()=>setFamily(value),
                                    className: `min-w-0 rounded-full px-2 py-2 text-center text-xs font-semibold sm:px-4 ${family === value ? "bg-[#005267] text-white" : "text-[#3f484c]"}`,
                                    children: label
                                }, value, false, {
                                    fileName: "[project]/src/components/home/home-fleet.tsx",
                                    lineNumber: 11,
                                    columnNumber: 655
                                }, this))
                        }, void 0, false, {
                            fileName: "[project]/src/components/home/home-fleet.tsx",
                            lineNumber: 11,
                            columnNumber: 428
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/components/home/home-fleet.tsx",
                    lineNumber: 11,
                    columnNumber: 126
                }, this),
                filtered.length ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 md:grid-cols-3 lg:grid-cols-4",
                    children: filtered.map((model)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "min-w-0 [&>article]:h-full",
                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$catalog$2f$catalog$2d$card$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["CatalogCard"], {
                                model: model,
                                compact: true
                            }, void 0, false, {
                                fileName: "[project]/src/components/home/home-fleet.tsx",
                                lineNumber: 11,
                                columnNumber: 1140
                            }, this)
                        }, model.code, false, {
                            fileName: "[project]/src/components/home/home-fleet.tsx",
                            lineNumber: 11,
                            columnNumber: 1079
                        }, this))
                }, void 0, false, {
                    fileName: "[project]/src/components/home/home-fleet.tsx",
                    lineNumber: 11,
                    columnNumber: 957
                }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "mt-8 rounded-2xl border border-dashed border-[#bfc8cd] bg-white p-8 text-center text-sm text-[#3f484c]",
                    children: unavailable ? t.fleetUnavailable : t.fleetEmpty
                }, void 0, false, {
                    fileName: "[project]/src/components/home/home-fleet.tsx",
                    lineNumber: 11,
                    columnNumber: 1194
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "mt-8 text-center",
                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
                        href: "/xe",
                        className: "inline-flex rounded-full border border-[#bfc8cd] bg-white px-6 py-3 text-sm font-semibold text-[#005267]",
                        children: [
                            t.all,
                            " →"
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/home/home-fleet.tsx",
                        lineNumber: 11,
                        columnNumber: 1404
                    }, this)
                }, void 0, false, {
                    fileName: "[project]/src/components/home/home-fleet.tsx",
                    lineNumber: 11,
                    columnNumber: 1370
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/src/components/home/home-fleet.tsx",
            lineNumber: 11,
            columnNumber: 78
        }, this)
    }, void 0, false, {
        fileName: "[project]/src/components/home/home-fleet.tsx",
        lineNumber: 11,
        columnNumber: 9
    }, this);
}
}),
"[project]/src/components/home/home-hero.tsx [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "HomeHero",
    ()=>HomeHero
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$react$2d$fontawesome$2f$dist$2f$index$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/@fortawesome/react-fontawesome/dist/index.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$free$2d$solid$2d$svg$2d$icons$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/@fortawesome/free-solid-svg-icons/index.mjs [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$messages$2f$home$2d$hero$2e$json$2e5b$json$5d2e$cjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/messages/home-hero.json.[json].cjs [app-ssr] (ecmascript)");
"use client";
;
;
;
;
;
;
function HomeHero({ models }) {
    const t = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$messages$2f$home$2d$hero$2e$json$2e5b$json$5d2e$cjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"].vi;
    const [family, setFamily] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("Motorcycle");
    const [model, setModel] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("");
    const [start, setStart] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("");
    const [end, setEnd] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("");
    const [locations, setLocations] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [locationFailed, setLocationFailed] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    const [location, setLocation] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("");
    const [result, setResult] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const key = `${model}|${start}|${end}`;
    const valid = Boolean(model && start && end && Date.parse(`${end}:00+07:00`) > Date.parse(`${start}:00+07:00`));
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        const controller = new AbortController();
        fetch("/api/booking-locations", {
            signal: controller.signal
        }).then(async (response)=>{
            if (!response.ok) throw new Error();
            const data = await response.json();
            if (!Array.isArray(data) || !data.every((item)=>typeof item === "string")) throw new Error();
            setLocations(data);
        }).catch(()=>{
            if (!controller.signal.aborted) setLocationFailed(true);
        });
        return ()=>controller.abort();
    }, []);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        if (!valid) return;
        const controller = new AbortController();
        const query = new URLSearchParams({
            start: `${start}:00+07:00`,
            end: `${end}:00+07:00`,
            paymentMethod: "Online"
        });
        fetch(`/api/catalog/${encodeURIComponent(model)}/quote?${query}`, {
            signal: controller.signal
        }).then(async (response)=>{
            if (!response.ok) throw new Error();
            const data = await response.json();
            if (typeof data.totalAmount !== "string" || !Array.isArray(data.vouchers)) throw new Error();
            setResult({
                key,
                quote: data
            });
        }).catch(()=>{
            if (!controller.signal.aborted) setResult({
                key,
                quote: null
            });
        });
        return ()=>controller.abort();
    }, [
        model,
        start,
        end,
        key,
        valid
    ]);
    const current = valid && result?.key === key ? result : null;
    const inputClass = "min-w-0 max-w-full w-full rounded-xl border border-[#bfc8cd] bg-white px-3 py-2.5 text-sm text-[#181c1e]";
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
        className: "home-reference-hero relative overflow-hidden border-b border-[#bfc8cd] bg-[#f1f4f6]",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "absolute inset-0 bg-gradient-to-r from-[#f7fafc]/80 via-[#f7fafc]/60 to-[#f7fafc]/10"
            }, void 0, false, {
                fileName: "[project]/src/components/home/home-hero.tsx",
                lineNumber: 46,
                columnNumber: 115
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "relative z-10 mx-auto grid max-w-7xl grid-cols-1 items-center gap-6 px-4 py-8 sm:px-6 sm:py-12 lg:grid-cols-12 lg:gap-8 lg:py-16",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "flex flex-col items-start gap-4 lg:col-span-7 lg:gap-6",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "inline-flex items-center gap-1 rounded-full border border-[#bfc8cd] bg-white px-3 py-1 text-xs font-semibold text-[#005267]",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$react$2d$fontawesome$2f$dist$2f$index$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["FontAwesomeIcon"], {
                                        icon: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$free$2d$solid$2d$svg$2d$icons$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["faLocationDot"],
                                        "aria-hidden": "true"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/home/home-hero.tsx",
                                        lineNumber: 47,
                                        columnNumber: 219
                                    }, this),
                                    " ",
                                    t.tag
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/home/home-hero.tsx",
                                lineNumber: 47,
                                columnNumber: 77
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                                className: "text-[32px] font-extrabold leading-[38px] tracking-tight text-[#181c1e] md:text-[52px] md:leading-[60px]",
                                children: t.title
                            }, void 0, false, {
                                fileName: "[project]/src/components/home/home-hero.tsx",
                                lineNumber: 47,
                                columnNumber: 293
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "max-w-prose text-base leading-6 text-[#3f484c]",
                                children: t.description
                            }, void 0, false, {
                                fileName: "[project]/src/components/home/home-hero.tsx",
                                lineNumber: 47,
                                columnNumber: 428
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "inline-flex items-center gap-2 rounded-full bg-[#005267] px-4 py-2 text-sm font-semibold text-white",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$react$2d$fontawesome$2f$dist$2f$index$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["FontAwesomeIcon"], {
                                        icon: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$free$2d$solid$2d$svg$2d$icons$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["faCircleCheck"],
                                        "aria-hidden": "true"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/home/home-hero.tsx",
                                        lineNumber: 47,
                                        columnNumber: 627
                                    }, this),
                                    t.quickHint
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/home/home-hero.tsx",
                                lineNumber: 47,
                                columnNumber: 509
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:gap-4",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                        href: "#doi-xe",
                                        className: "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#005267] px-3 py-3 text-center text-sm sm:px-6 font-semibold text-white",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$react$2d$fontawesome$2f$dist$2f$index$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["FontAwesomeIcon"], {
                                                icon: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$free$2d$solid$2d$svg$2d$icons$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["faMotorcycle"],
                                                "aria-hidden": "true"
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/home/home-hero.tsx",
                                                lineNumber: 47,
                                                columnNumber: 967
                                            }, this),
                                            t.discover
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/components/home/home-hero.tsx",
                                        lineNumber: 47,
                                        columnNumber: 793
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
                                        href: "#uu-dai",
                                        className: "inline-flex min-h-12 items-center justify-center rounded-full border border-[#bfc8cd] bg-white px-3 py-3 text-center text-sm sm:px-6 font-semibold text-[#005267]",
                                        children: t.offersLink
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/home/home-hero.tsx",
                                        lineNumber: 47,
                                        columnNumber: 1041
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/home/home-hero.tsx",
                                lineNumber: 47,
                                columnNumber: 706
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/home/home-hero.tsx",
                        lineNumber: 47,
                        columnNumber: 5
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("aside", {
                        className: "flex flex-col min-w-0 gap-4 rounded-3xl border border-[#bfc8cd] bg-white p-4 shadow-lg sm:p-6 lg:col-span-5",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "text-xs font-semibold text-[#005267]",
                                        children: t.quickLabel
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/home/home-hero.tsx",
                                        lineNumber: 48,
                                        columnNumber: 137
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                        className: "mt-1 text-xl font-bold text-[#181c1e] sm:text-2xl",
                                        children: t.quickTitle
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/home/home-hero.tsx",
                                        lineNumber: 48,
                                        columnNumber: 213
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/home/home-hero.tsx",
                                lineNumber: 48,
                                columnNumber: 132
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "text-sm text-[#3f484c]",
                                children: t.quickIntro
                            }, void 0, false, {
                                fileName: "[project]/src/components/home/home-hero.tsx",
                                lineNumber: 48,
                                columnNumber: 304
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                "aria-label": t.familyLabel,
                                className: "grid grid-cols-2 gap-2 rounded-2xl border border-[#bfc8cd] bg-[#f1f4f6] p-1",
                                children: [
                                    [
                                        "Motorcycle",
                                        t.motorcycle,
                                        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$free$2d$solid$2d$svg$2d$icons$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["faMotorcycle"]
                                    ],
                                    [
                                        "Car",
                                        t.car,
                                        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$free$2d$solid$2d$svg$2d$icons$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["faCar"]
                                    ]
                                ].map(([value, label, icon])=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                        type: "button",
                                        "aria-pressed": family === value,
                                        onClick: ()=>{
                                            setFamily(value);
                                            setModel("");
                                        },
                                        className: `flex items-center justify-center gap-2 min-w-0 rounded-xl px-2 py-3 text-center text-sm font-semibold sm:px-4 ${family === value ? "bg-[#005267] text-white" : "text-[#3f484c]"}`,
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$react$2d$fontawesome$2f$dist$2f$index$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["FontAwesomeIcon"], {
                                                icon: icon,
                                                "aria-hidden": "true"
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/home/home-hero.tsx",
                                                lineNumber: 48,
                                                columnNumber: 901
                                            }, this),
                                            label
                                        ]
                                    }, value, true, {
                                        fileName: "[project]/src/components/home/home-hero.tsx",
                                        lineNumber: 48,
                                        columnNumber: 592
                                    }, this))
                            }, void 0, false, {
                                fileName: "[project]/src/components/home/home-hero.tsx",
                                lineNumber: 48,
                                columnNumber: 360
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                className: "space-y-1 text-sm font-semibold",
                                children: [
                                    t.modelLabel,
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("select", {
                                        className: inputClass,
                                        value: model,
                                        onChange: (event)=>setModel(event.target.value),
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                                value: "",
                                                children: t.modelPlaceholder
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/home/home-hero.tsx",
                                                lineNumber: 49,
                                                columnNumber: 164
                                            }, this),
                                            models.filter((item)=>item.family === family).map((item)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                                    value: item.code,
                                                    children: item.displayName
                                                }, item.code, false, {
                                                    fileName: "[project]/src/components/home/home-hero.tsx",
                                                    lineNumber: 49,
                                                    columnNumber: 269
                                                }, this))
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/components/home/home-hero.tsx",
                                        lineNumber: 49,
                                        columnNumber: 70
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/home/home-hero.tsx",
                                lineNumber: 49,
                                columnNumber: 5
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                        className: "space-y-1 text-sm font-semibold",
                                        children: [
                                            t.pickupLabel,
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                type: "datetime-local",
                                                className: inputClass,
                                                value: start,
                                                onChange: (event)=>setStart(event.target.value)
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/home/home-hero.tsx",
                                                lineNumber: 50,
                                                columnNumber: 134
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/components/home/home-hero.tsx",
                                        lineNumber: 50,
                                        columnNumber: 68
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                        className: "space-y-1 text-sm font-semibold",
                                        children: [
                                            t.returnLabel,
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                type: "datetime-local",
                                                className: inputClass,
                                                value: end,
                                                onChange: (event)=>setEnd(event.target.value)
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/home/home-hero.tsx",
                                                lineNumber: 50,
                                                columnNumber: 325
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/components/home/home-hero.tsx",
                                        lineNumber: 50,
                                        columnNumber: 259
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/home/home-hero.tsx",
                                lineNumber: 50,
                                columnNumber: 5
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                className: "space-y-1 text-sm font-semibold",
                                children: [
                                    t.locationLabel,
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("select", {
                                        className: inputClass,
                                        value: location,
                                        onChange: (event)=>setLocation(event.target.value),
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                                value: "",
                                                children: locationFailed ? t.locationUnavailable : t.locationPlaceholder
                                            }, void 0, false, {
                                                fileName: "[project]/src/components/home/home-hero.tsx",
                                                lineNumber: 51,
                                                columnNumber: 173
                                            }, this),
                                            locations?.map((item)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                                    value: item,
                                                    children: item
                                                }, item, false, {
                                                    fileName: "[project]/src/components/home/home-hero.tsx",
                                                    lineNumber: 51,
                                                    columnNumber: 287
                                                }, this))
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/components/home/home-hero.tsx",
                                        lineNumber: 51,
                                        columnNumber: 73
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/home/home-hero.tsx",
                                lineNumber: 51,
                                columnNumber: 5
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "rounded-xl border border-[#bfc8cd] bg-[#f1f4f6] p-4 text-sm text-[#3f484c]",
                                "aria-live": "polite",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "block text-xs",
                                        children: t.estimateLabel
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/home/home-hero.tsx",
                                        lineNumber: 52,
                                        columnNumber: 116
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("strong", {
                                        className: "mt-1 block text-lg text-[#005267]",
                                        children: !valid ? t.estimateHint : !current ? t.estimateLoading : current.quote ? `${Number(current.quote.totalAmount).toLocaleString("vi-VN")} ₫` : t.estimateUnavailable
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/home/home-hero.tsx",
                                        lineNumber: 52,
                                        columnNumber: 172
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "mt-1 block text-xs",
                                        children: t.estimateFees
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/home/home-hero.tsx",
                                        lineNumber: 52,
                                        columnNumber: 398
                                    }, this),
                                    current?.quote?.vouchers.filter((voucher)=>voucher.eligible).map((voucher)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            className: "mt-2 mr-2 inline-block rounded-full bg-[#a63b00] px-3 py-1 text-xs font-semibold text-white",
                                            children: [
                                                voucher.groupName,
                                                ": ",
                                                voucher.percent,
                                                "%"
                                            ]
                                        }, voucher.code, true, {
                                            fileName: "[project]/src/components/home/home-hero.tsx",
                                            lineNumber: 52,
                                            columnNumber: 535
                                        }, this))
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/home/home-hero.tsx",
                                lineNumber: 52,
                                columnNumber: 5
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
                                href: model ? `/xe/${encodeURIComponent(model)}` : `/xe?family=${family}`,
                                className: "flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#005267] px-4 text-sm font-semibold text-white",
                                children: [
                                    t.quickButton,
                                    " ",
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$react$2d$fontawesome$2f$dist$2f$index$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["FontAwesomeIcon"], {
                                        icon: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$free$2d$solid$2d$svg$2d$icons$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["faArrowRight"],
                                        "aria-hidden": "true"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/home/home-hero.tsx",
                                        lineNumber: 52,
                                        columnNumber: 939
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/home/home-hero.tsx",
                                lineNumber: 52,
                                columnNumber: 718
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/home/home-hero.tsx",
                        lineNumber: 48,
                        columnNumber: 5
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/components/home/home-hero.tsx",
                lineNumber: 46,
                columnNumber: 219
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/src/components/home/home-hero.tsx",
        lineNumber: 46,
        columnNumber: 10
    }, this);
}
}),
"[project]/src/lib/catalog/media.ts [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "catalogMediaUrl",
    ()=>catalogMediaUrl
]);
function catalogMediaUrl(imageId, fileName) {
    if (!/^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i.test(imageId) || !/^[a-z\d][a-z\d._-]{0,127}$/i.test(fileName)) return null;
    return `/media/catalog/${imageId}/${encodeURIComponent(fileName)}`;
}
}),
"[project]/src/lib/catalog/money.ts [app-ssr] (ecmascript)", ((__turbopack_context__) => {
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
}),
"[project]/src/lib/notification-core.ts [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "createNotifications",
    ()=>createNotifications
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$fontawesome$2d$svg$2d$core$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/@fortawesome/fontawesome-svg-core/index.mjs [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$free$2d$solid$2d$svg$2d$icons$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/@fortawesome/free-solid-svg-icons/index.mjs [app-ssr] (ecmascript)");
;
;
function createNotifications(load, messages, bookingMessages) {
    let locale = "vi";
    let active = null;
    let owner = 0;
    let engine = null;
    const text = (key)=>{
        if (!Object.hasOwn(messages.vi, key)) throw new Error("Unknown notification translation key.");
        return messages[locale]?.[key] ?? messages.vi[key];
    };
    const defaults = ()=>({
            confirmButtonText: text("ok"),
            cancelButtonText: text("cancel"),
            confirmButtonColor: "var(--coastal-ocean, #087EA4)",
            cancelButtonColor: "var(--coastal-navy, #123C50)",
            background: "#ffffff",
            color: "var(--coastal-navy, #123C50)",
            customClass: {
                popup: "sangrental-notification"
            },
            returnFocus: true,
            showClass: {
                popup: ""
            },
            hideClass: {
                popup: ""
            }
        });
    async function show(key, kind, toast = false) {
        if (active) return;
        active = "popup";
        try {
            engine = await load();
            await engine.fire({
                ...defaults(),
                text: text(key),
                icon: kind,
                toast,
                position: toast ? "top-end" : "center",
                timer: toast ? 3500 : undefined,
                showConfirmButton: !toast
            });
        } finally{
            active = null;
        }
    }
    return {
        setLocale (value) {
            locale = Object.hasOwn(messages, value) ? value : "vi";
        },
        success: (key)=>show(key, "success"),
        error: (key)=>show(key, "error"),
        warning: (key)=>show(key, "warning"),
        info: (key)=>show(key, "info"),
        toast: (key, kind = "info")=>show(key, kind, true),
        async bookingError (key) {
            if (active) return;
            active = "popup";
            try {
                engine = await load();
                await engine.fire({
                    ...defaults(),
                    text: bookingMessages?.[key] ?? text("error"),
                    icon: key === "pending" ? "warning" : "error"
                });
            } finally{
                active = null;
            }
        },
        async bookingConfirmed () {
            if (active) return "dismiss";
            active = "popup";
            try {
                engine = await load();
                const result = await engine.fire({
                    ...defaults(),
                    titleText: text("bookingSuccessTitle"),
                    text: text("bookingSuccessText"),
                    icon: "success",
                    showCloseButton: true,
                    showDenyButton: true,
                    confirmButtonText: `${(0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$fontawesome$2d$svg$2d$core$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["icon"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$free$2d$solid$2d$svg$2d$icons$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["faTruckFast"]).html.join("")} ${text("bookingView")}`,
                    denyButtonText: `${(0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$fontawesome$2d$svg$2d$core$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["icon"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$fortawesome$2f$free$2d$solid$2d$svg$2d$icons$2f$index$2e$mjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["faCartShopping"]).html.join("")} ${text("bookingContinue")}`,
                    customClass: {
                        popup: "booking-success-popup",
                        actions: "booking-success-actions",
                        confirmButton: "booking-success-view",
                        denyButton: "booking-success-continue"
                    }
                });
                return result.isConfirmed ? "order" : result.isDenied ? "browse" : "dismiss";
            } finally{
                active = null;
            }
        },
        async confirm (options) {
            if (active) return false;
            active = "popup";
            try {
                engine = await load();
                const result = await engine.fire({
                    ...defaults(),
                    text: text(options.message),
                    icon: "warning",
                    showCancelButton: true,
                    focusCancel: true,
                    allowOutsideClick: false
                });
                return result.isConfirmed === true;
            } finally{
                active = null;
            }
        },
        async loading (key) {
            if (active) return null;
            active = "loading";
            const token = ++owner;
            try {
                engine = await load();
                void engine.fire({
                    ...defaults(),
                    text: text(key),
                    allowOutsideClick: false,
                    allowEscapeKey: false,
                    showConfirmButton: false,
                    didOpen: ()=>engine?.showLoading()
                }).catch(()=>{
                    if (active === "loading" && owner === token) active = null;
                });
                return token;
            } catch (error) {
                active = null;
                throw error;
            }
        },
        closeLoading (token) {
            if (active !== "loading" || token !== owner) return;
            engine?.close();
            active = null;
        }
    };
}
}),
"[project]/src/lib/notification-service.ts [app-ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "NotificationService",
    ()=>NotificationService
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$notification$2d$core$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/notification-core.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$messages$2f$notifications$2e$json$2e5b$json$5d2e$cjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/messages/notifications.json.[json].cjs [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$messages$2f$booking$2e$json$2e5b$json$5d2e$cjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/messages/booking.json.[json].cjs [app-ssr] (ecmascript)");
"use client";
;
;
;
const NotificationService = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$notification$2d$core$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["createNotifications"])(async ()=>{
    if ("TURBOPACK compile-time truthy", 1) throw new Error("Notifications require an interactive browser.");
    const { default: Swal } = await __turbopack_context__.A("[project]/node_modules/sweetalert2/dist/sweetalert2.esm.all.js [app-ssr] (ecmascript, async loader)");
    return Swal;
}, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$messages$2f$notifications$2e$json$2e5b$json$5d2e$cjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$messages$2f$booking$2e$json$2e5b$json$5d2e$cjs__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"].vi);
}),
"[project]/src/messages/album.json.[json].cjs [app-ssr] (ecmascript)", ((__turbopack_context__, module, exports) => {

module.exports = {
    "vi": {
        "eyebrow": "Album khách hàng thực tế",
        "title": "Khoảnh khắc đồng hành cùng SangRental",
        "description": "Những bức ảnh check-in thực tế được khách hàng gửi về từ các cung đường đẹp nhất Đà Nẵng, Hội An, Hải Vân và Huế.",
        "empty": "Chưa có ảnh khách hàng được công bố.",
        "unavailable": "Album tạm thời không khả dụng.",
        "strip": "Ảnh check-in từ khách hàng",
        "link": "Đặt xe cho hành trình của bạn",
        "reviewEyebrow": "Đánh giá từ khách hàng",
        "reviewTitle": "Khách hàng nói gì về SangRental",
        "reviewDescription": "Sự hài lòng của bạn là động lực lớn nhất của chúng tôi",
        "previousReview": "Đánh giá trước",
        "nextReview": "Đánh giá tiếp theo",
        "reviewUnavailable": "Dữ liệu đánh giá chưa được kết nối.",
        "viewPhoto": "Xem ảnh",
        "viewerTitle": "Xem ảnh khách hàng",
        "closeViewer": "Đóng ảnh",
        "previousPhoto": "Ảnh trước",
        "nextPhoto": "Ảnh tiếp theo",
        "reviewEmpty": "Chưa có đánh giá được công bố.",
        "reviewStars": "sao",
        "reviewPause": "Dừng tự trượt",
        "reviewResume": "Bật tự trượt"
    },
    "en": {
        "eyebrow": "Customer photo album",
        "title": "Moments with SangRental",
        "description": "Real travel photos shared by customers on their journeys.",
        "empty": "No customer photos have been published yet.",
        "unavailable": "The album is temporarily unavailable.",
        "strip": "Photos shared by customers",
        "link": "Book a vehicle for your trip",
        "viewPhoto": "View photo",
        "viewerTitle": "Customer photo viewer",
        "closeViewer": "Close photo",
        "previousPhoto": "Previous photo",
        "nextPhoto": "Next photo",
        "reviewEmpty": "No reviews have been published yet.",
        "reviewStars": "stars"
    },
    "ko": {
        "eyebrow": "고객 사진 앨범",
        "title": "SangRental과 함께한 순간",
        "description": "고객이 여행 중 공유한 실제 사진입니다.",
        "empty": "게시된 고객 사진이 없습니다.",
        "unavailable": "앨범을 일시적으로 사용할 수 없습니다.",
        "strip": "고객이 공유한 사진",
        "link": "여행을 위한 차량 예약",
        "viewPhoto": "?? ??",
        "viewerTitle": "?? ?? ??",
        "closeViewer": "?? ??",
        "previousPhoto": "?? ??",
        "nextPhoto": "?? ??",
        "reviewEmpty": "??? ??? ????.",
        "reviewStars": "?"
    },
    "zh-CN": {
        "eyebrow": "客户相册",
        "title": "与 SangRental 同行的时刻",
        "description": "客户旅途中分享的真实照片。",
        "empty": "暂无公开的客户照片。",
        "unavailable": "相册暂时不可用。",
        "strip": "客户分享的照片",
        "link": "为您的旅程预订车辆",
        "viewPhoto": "????",
        "viewerTitle": "???????",
        "closeViewer": "????",
        "previousPhoto": "?????",
        "nextPhoto": "?????",
        "reviewEmpty": "???????",
        "reviewStars": "?"
    },
    "ja": {
        "eyebrow": "お客様の写真アルバム",
        "title": "SangRentalと過ごした瞬間",
        "description": "お客様が旅先で共有した実際の写真です。",
        "empty": "公開されたお客様の写真はまだありません。",
        "unavailable": "アルバムは現在ご利用いただけません。",
        "strip": "お客様が共有した写真",
        "link": "旅の車両を予約する",
        "viewPhoto": "?????",
        "viewerTitle": "?????????",
        "closeViewer": "??????",
        "previousPhoto": "????",
        "nextPhoto": "????",
        "reviewEmpty": "??????????????????",
        "reviewStars": "??"
    },
    "th": {
        "eyebrow": "อัลบั้มภาพลูกค้า",
        "title": "ช่วงเวลาร่วมกับ SangRental",
        "description": "ภาพการเดินทางจริงที่ลูกค้าแบ่งปัน",
        "empty": "ยังไม่มีภาพลูกค้าที่เผยแพร่",
        "unavailable": "อัลบั้มไม่พร้อมใช้งานชั่วคราว",
        "strip": "ภาพที่ลูกค้าแบ่งปัน",
        "link": "จองรถสำหรับการเดินทาง",
        "viewPhoto": "?????",
        "viewerTitle": "???????????",
        "closeViewer": "??????",
        "previousPhoto": "???????????",
        "nextPhoto": "????????",
        "reviewEmpty": "???????????????????????",
        "reviewStars": "???"
    }
};
}),
"[project]/src/messages/floating-contact.json.[json].cjs [app-ssr] (ecmascript)", ((__turbopack_context__, module, exports) => {

module.exports = {
    "vi": {
        "zalo": "Liên hệ qua Zalo",
        "phone": "Gọi điện thoại",
        "backToTop": "Về đầu trang"
    },
    "en": {
        "zalo": "Contact via Zalo",
        "phone": "Call",
        "backToTop": "Back to top"
    },
    "ko": {
        "zalo": "Zalo로 문의",
        "phone": "전화하기",
        "backToTop": "맨 위로"
    },
    "zh-CN": {
        "zalo": "通过 Zalo 联系",
        "phone": "拨打电话",
        "backToTop": "返回顶部"
    },
    "ja": {
        "zalo": "Zaloで問い合わせ",
        "phone": "電話する",
        "backToTop": "トップへ戻る"
    },
    "th": {
        "zalo": "ติดต่อผ่าน Zalo",
        "phone": "โทรศัพท์",
        "backToTop": "กลับด้านบน"
    }
};
}),
"[project]/src/messages/inquiry.json.[json].cjs [app-ssr] (ecmascript)", ((__turbopack_context__, module, exports) => {

module.exports = {
    "vi": {
        "title": "Đăng ký tư vấn & nhận báo giá",
        "description": "Để lại thông tin để SangRental liên hệ và tư vấn mẫu xe phù hợp cho chuyến đi của bạn.",
        "notice": "Yêu cầu tư vấn không giữ xe và không phát sinh thanh toán.",
        "hotline": "Hotline liên hệ",
        "name": "Họ và tên",
        "phone": "Số điện thoại / Zalo",
        "vehicle": "Loại phương tiện quan tâm",
        "choose": "Chọn loại phương tiện",
        "pickup": "Địa điểm nhận xe mong muốn",
        "note": "Ghi chú và thời gian dự kiến",
        "send": "Gửi yêu cầu tư vấn",
        "retry": "Thử gửi lại",
        "pending": "Chưa xác nhận được kết quả gửi. Hãy thử lại để tránh gửi trùng.",
        "invalid": "Vui lòng kiểm tra họ tên và số điện thoại.",
        "sending": "Đang gửi..."
    }
};
}),
"[project]/src/messages/notifications.json.[json].cjs [app-ssr] (ecmascript)", ((__turbopack_context__, module, exports) => {

module.exports = {
    "vi": {
        "ready": "Thao tác đã hoàn tất.",
        "error": "Có lỗi xảy ra. Vui lòng thử lại.",
        "warning": "Vui lòng kiểm tra trước khi tiếp tục.",
        "info": "Chức năng đang được chuẩn bị.",
        "confirm": "Bạn có muốn tiếp tục không?",
        "loading": "Đang xử lý…",
        "ok": "Đồng ý",
        "cancel": "Hủy",
        "authFailed": "Không thể đăng nhập. Kiểm tra thông tin tài khoản hoặc liên hệ quản trị viên.",
        "authUnavailable": "Chưa thể kết nối hệ thống đăng nhập. Vui lòng thử lại sau.",
        "confirmDelete": "Bạn có muốn xóa phân loại xe này không?",
        "confirmDeleteBrand": "Bạn có muốn xóa hãng xe này không?",
        "bookingSuccessTitle": "Cảm ơn bạn đã đặt hàng!",
        "bookingSuccessText": "Thanh toán của bạn đã được ghi nhận thành công.",
        "bookingView": "Xem đơn hàng",
        "bookingContinue": "Tiếp tục mua sắm"
    },
    "en": {
        "ready": "The operation is complete.",
        "error": "Something went wrong. Please try again.",
        "warning": "Please check before continuing.",
        "info": "This feature is being prepared.",
        "confirm": "Would you like to continue?",
        "loading": "Processing…",
        "ok": "Confirm",
        "cancel": "Cancel",
        "authFailed": "Unable to sign in. Check your credentials or contact your administrator.",
        "authUnavailable": "The sign-in service is unavailable. Please try again later.",
        "confirmDelete": "Do you want to delete this vehicle category?",
        "confirmDeleteBrand": "Do you want to delete this vehicle brand?",
        "bookingSuccessTitle": "Thank you for your booking!",
        "bookingSuccessText": "Your payment has been recorded successfully.",
        "bookingView": "View booking",
        "bookingContinue": "Continue shopping"
    },
    "ko": {
        "ready": "작업이 완료되었습니다.",
        "error": "오류가 발생했습니다. 다시 시도해 주세요.",
        "warning": "계속하기 전에 확인해 주세요.",
        "info": "기능을 준비 중입니다.",
        "confirm": "계속하시겠습니까?",
        "loading": "처리 중…",
        "ok": "확인",
        "cancel": "취소",
        "authFailed": "로그인할 수 없습니다. 계정 정보를 확인하거나 관리자에게 문의해 주세요.",
        "authUnavailable": "로그인 서비스에 연결할 수 없습니다. 나중에 다시 시도해 주세요.",
        "confirmDelete": "이 차량 분류를 삭제하시겠습니까?",
        "confirmDeleteBrand": "이 차량 브랜드를 삭제하시겠습니까?",
        "bookingSuccessTitle": "예약해 주셔서 감사합니다!",
        "bookingSuccessText": "결제가 정상적으로 기록되었습니다.",
        "bookingView": "예약 보기",
        "bookingContinue": "계속 쇼핑하기"
    },
    "zh-CN": {
        "ready": "操作已完成。",
        "error": "发生错误，请重试。",
        "warning": "请先检查再继续。",
        "info": "此功能正在准备中。",
        "confirm": "是否继续？",
        "loading": "处理中…",
        "ok": "确认",
        "cancel": "取消",
        "authFailed": "无法登录。请检查账户信息或联系管理员。",
        "authUnavailable": "登录服务暂时不可用，请稍后重试。",
        "confirmDelete": "确定要删除此车辆分类吗？",
        "confirmDeleteBrand": "确定要删除此车辆品牌吗？",
        "bookingSuccessTitle": "感谢您的预订！",
        "bookingSuccessText": "您的付款已成功记录。",
        "bookingView": "查看订单",
        "bookingContinue": "继续浏览"
    },
    "ja": {
        "ready": "操作が完了しました。",
        "error": "エラーが発生しました。もう一度お試しください。",
        "warning": "続行する前に確認してください。",
        "info": "この機能は準備中です。",
        "confirm": "続行しますか？",
        "loading": "処理中…",
        "ok": "確認",
        "cancel": "キャンセル",
        "authFailed": "ログインできません。アカウント情報を確認するか、管理者にお問い合わせください。",
        "authUnavailable": "ログインサービスに接続できません。しばらくしてから再度お試しください。",
        "confirmDelete": "この車両分類を削除しますか？",
        "confirmDeleteBrand": "この車両ブランドを削除しますか？",
        "bookingSuccessTitle": "ご予約ありがとうございます！",
        "bookingSuccessText": "お支払いを受け付けました。",
        "bookingView": "予約を見る",
        "bookingContinue": "買い物を続ける"
    },
    "th": {
        "ready": "ดำเนินการเสร็จสิ้นแล้ว",
        "error": "เกิดข้อผิดพลาด โปรดลองอีกครั้ง",
        "warning": "โปรดตรวจสอบก่อนดำเนินการต่อ",
        "info": "กำลังเตรียมฟีเจอร์นี้",
        "confirm": "ต้องการดำเนินการต่อหรือไม่",
        "loading": "กำลังดำเนินการ…",
        "ok": "ยืนยัน",
        "cancel": "ยกเลิก",
        "authFailed": "เข้าสู่ระบบไม่ได้ โปรดตรวจสอบข้อมูลบัญชีหรือติดต่อผู้ดูแลระบบ",
        "authUnavailable": "ไม่สามารถเชื่อมต่อบริการเข้าสู่ระบบได้ โปรดลองอีกครั้งในภายหลัง",
        "confirmDelete": "ต้องการลบประเภทรถนี้หรือไม่?",
        "confirmDeleteBrand": "ต้องการลบยี่ห้อรถนี้หรือไม่?",
        "bookingSuccessTitle": "ขอบคุณสำหรับการจอง",
        "bookingSuccessText": "ระบบบันทึกการชำระเงินแล้ว",
        "bookingView": "ดูการจอง",
        "bookingContinue": "เลือกชมรถต่อ"
    }
};
}),
"[project]/src/messages/pricing.json.[json].cjs [app-ssr] (ecmascript)", ((__turbopack_context__, module, exports) => {

module.exports = {
    "vi": {
        "title": "Tính giá thuê",
        "explanation": "Giờ nhận và trả theo giờ Việt Nam. Báo giá chưa bao gồm phí giao xe và chưa giữ xe.",
        "pickup": "Nhận xe",
        "return": "Trả xe",
        "payment": "Phương thức thanh toán dự kiến",
        "other": "Khác / chưa chọn",
        "online": "Online",
        "onlineHint": "Ưu đãi online trong báo giá có điều kiện; việc thanh toán chưa được thực hiện.",
        "loading": "Đang tính…",
        "calculate": "Xem báo giá",
        "needDates": "Vui lòng chọn ngày giờ nhận và trả xe.",
        "invalidDates": "Giờ trả xe phải sau giờ nhận xe.",
        "quoteFailed": "Không thể tính báo giá. Vui lòng kiểm tra lại thời gian hoặc thử sau.",
        "connectionFailed": "Không thể kết nối để tính báo giá. Vui lòng thử lại.",
        "minimumDays": "Mã {code} chỉ áp dụng từ {min} ngày. Vui lòng thuê thêm {remaining} ngày tính tiền để đủ điều kiện.",
        "customerUnverified": "Mã này dành cho khách đã được xác minh từng thanh toán.",
        "usageLimit": "Mã ưu đãi đã hết lượt sử dụng.",
        "onlineRequired": "Vui lòng chọn phương thức thanh toán online để xem ưu đãi này.",
        "days": "Số ngày tính tiền",
        "rental": "Tiền thuê",
        "discount": "Giảm giá",
        "total": "Tạm tính",
        "selectVoucher": "Chọn mã ưu đãi của bạn",
        "onePerGroup": "Chọn tối đa một mã cho mỗi loại.",
        "back": "← Chi tiết mẫu xe",
        "pageTitle": "Báo giá {name}",
        "contact": "Liên hệ",
        "contactDetail": "Giá thuê chưa được cấu hình. Vui lòng liên hệ cửa hàng.",
        "unavailable": "Không thể tải thông tin mẫu xe. Vui lòng thử lại sau.",
        "perDay": "/ ngày"
    },
    "en": {
        "title": "Rental estimate",
        "explanation": "Pickup and return use Vietnam time. The estimate excludes delivery and does not reserve a vehicle.",
        "pickup": "Pickup",
        "return": "Return",
        "payment": "Intended payment method",
        "other": "Other / not selected",
        "online": "Online",
        "onlineHint": "Online discounts are conditional; payment has not been made.",
        "loading": "Calculating…",
        "calculate": "View estimate",
        "needDates": "Choose pickup and return times.",
        "invalidDates": "Return must be after pickup.",
        "quoteFailed": "Could not calculate the estimate. Check the dates or try again.",
        "connectionFailed": "Could not connect to calculate the estimate. Try again.",
        "minimumDays": "Code {code} requires at least {min} chargeable days. Rent for {remaining} more chargeable days to qualify.",
        "customerUnverified": "This code requires verified previous payment.",
        "onlineRequired": "Select online payment to see this offer.",
        "days": "Chargeable days",
        "rental": "Rental amount",
        "discount": "Discount",
        "total": "Estimate",
        "selectVoucher": "Choose your offers",
        "onePerGroup": "Choose at most one code per group.",
        "back": "← Vehicle details",
        "pageTitle": "Estimate for {name}",
        "contact": "Contact us",
        "contactDetail": "The rental rate is not configured. Please contact the shop.",
        "unavailable": "Vehicle information is unavailable. Please try again later.",
        "perDay": "/ day"
    },
    "ko": {
        "title": "대여 견적",
        "explanation": "인수 및 반납 시간은 베트남 시간입니다. 견적에는 배송비가 포함되지 않으며 차량이 예약되지 않습니다.",
        "pickup": "인수",
        "return": "반납",
        "payment": "예정 결제 방법",
        "other": "기타 / 미선택",
        "online": "온라인",
        "onlineHint": "온라인 할인은 조건부이며 아직 결제되지 않았습니다.",
        "loading": "계산 중…",
        "calculate": "견적 보기",
        "needDates": "인수 및 반납 시간을 선택하세요.",
        "invalidDates": "반납은 인수 이후여야 합니다.",
        "quoteFailed": "견적을 계산할 수 없습니다. 시간을 확인하거나 다시 시도하세요.",
        "connectionFailed": "견적 서버에 연결할 수 없습니다. 다시 시도하세요.",
        "minimumDays": "{code} 코드는 최소 {min}일이 필요합니다. {remaining}일을 더 대여하세요.",
        "customerUnverified": "이 코드는 이전 결제 확인이 필요합니다.",
        "onlineRequired": "이 혜택을 보려면 온라인 결제를 선택하세요.",
        "days": "요금 적용 일수",
        "rental": "대여 금액",
        "discount": "할인",
        "total": "예상 금액",
        "selectVoucher": "혜택 선택",
        "onePerGroup": "그룹마다 최대 한 코드를 선택하세요.",
        "back": "← 차량 상세",
        "pageTitle": "{name} 견적",
        "contact": "문의",
        "contactDetail": "대여 요금이 설정되지 않았습니다. 매장에 문의하세요.",
        "unavailable": "차량 정보를 불러올 수 없습니다. 나중에 다시 시도하세요.",
        "perDay": "/ 일"
    },
    "zh-CN": {
        "title": "租赁报价",
        "explanation": "取车和还车时间采用越南时间。报价不含配送费，也不会预留车辆。",
        "pickup": "取车",
        "return": "还车",
        "payment": "预计付款方式",
        "other": "其他 / 未选择",
        "online": "在线支付",
        "onlineHint": "在线优惠有条件；尚未完成支付。",
        "loading": "计算中…",
        "calculate": "查看报价",
        "needDates": "请选择取车和还车时间。",
        "invalidDates": "还车时间必须晚于取车时间。",
        "quoteFailed": "无法计算报价，请检查时间或重试。",
        "connectionFailed": "无法连接报价服务，请重试。",
        "minimumDays": "优惠码 {code} 至少需要 {min} 个计费日。请再租 {remaining} 个计费日。",
        "customerUnverified": "此优惠码需要验证以前的付款记录。",
        "onlineRequired": "请选择在线支付以查看此优惠。",
        "days": "计费天数",
        "rental": "租金",
        "discount": "优惠",
        "total": "预估金额",
        "selectVoucher": "选择优惠",
        "onePerGroup": "每个类别最多选择一个优惠码。",
        "back": "← 车辆详情",
        "pageTitle": "{name} 报价",
        "contact": "联系我们",
        "contactDetail": "尚未设置租金，请联系门店。",
        "unavailable": "无法加载车辆信息，请稍后重试。",
        "perDay": "/ 天"
    },
    "ja": {
        "title": "レンタル見積もり",
        "explanation": "受取と返却はベトナム時間です。見積もりに配送料は含まれず、車両は確保されません。",
        "pickup": "受取",
        "return": "返却",
        "payment": "予定する支払方法",
        "other": "その他 / 未選択",
        "online": "オンライン",
        "onlineHint": "オンライン割引は条件付きです。支払いはまだ完了していません。",
        "loading": "計算中…",
        "calculate": "見積もりを見る",
        "needDates": "受取と返却の日時を選択してください。",
        "invalidDates": "返却日時は受取日時より後にしてください。",
        "quoteFailed": "見積もりを計算できません。日時を確認して再試行してください。",
        "connectionFailed": "見積もりに接続できません。再試行してください。",
        "minimumDays": "コード {code} は最低 {min} 課金日が必要です。あと {remaining} 課金日必要です。",
        "customerUnverified": "このコードには過去の支払い確認が必要です。",
        "onlineRequired": "この特典を見るにはオンライン支払いを選択してください。",
        "days": "課金日数",
        "rental": "レンタル料金",
        "discount": "割引",
        "total": "概算",
        "selectVoucher": "特典を選択",
        "onePerGroup": "各グループから最大1コードを選択できます。",
        "back": "← 車両詳細",
        "pageTitle": "{name} の見積もり",
        "contact": "お問い合わせ",
        "contactDetail": "料金が設定されていません。店舗にお問い合わせください。",
        "unavailable": "車両情報を読み込めません。後でもう一度お試しください。",
        "perDay": "/ 日"
    },
    "th": {
        "title": "ประเมินค่าเช่า",
        "explanation": "เวลารับและคืนเป็นเวลาเวียดนาม ราคาประเมินไม่รวมค่าจัดส่งและไม่ได้จองรถ",
        "pickup": "รับรถ",
        "return": "คืนรถ",
        "payment": "วิธีชำระเงินที่คาดไว้",
        "other": "อื่น ๆ / ยังไม่เลือก",
        "online": "ออนไลน์",
        "onlineHint": "ส่วนลดออนไลน์มีเงื่อนไข และยังไม่ได้ชำระเงิน",
        "loading": "กำลังคำนวณ…",
        "calculate": "ดูราคาประเมิน",
        "needDates": "กรุณาเลือกเวลารับและคืนรถ",
        "invalidDates": "เวลาคืนต้องหลังเวลารับรถ",
        "quoteFailed": "ไม่สามารถคำนวณราคาได้ ตรวจสอบเวลาหรือลองอีกครั้ง",
        "connectionFailed": "ไม่สามารถเชื่อมต่อเพื่อคำนวณราคาได้ โปรดลองอีกครั้ง",
        "minimumDays": "รหัส {code} ต้องเช่าอย่างน้อย {min} วันคิดค่าบริการ กรุณาเช่าเพิ่ม {remaining} วัน",
        "customerUnverified": "รหัสนี้ต้องยืนยันประวัติการชำระเงินก่อนหน้า",
        "onlineRequired": "เลือกชำระเงินออนไลน์เพื่อดูข้อเสนอนี้",
        "days": "จำนวนวันที่คิดเงิน",
        "rental": "ค่าเช่า",
        "discount": "ส่วนลด",
        "total": "ราคาประเมิน",
        "selectVoucher": "เลือกข้อเสนอ",
        "onePerGroup": "เลือกได้ไม่เกินหนึ่งรหัสต่อประเภท",
        "back": "← รายละเอียดรถ",
        "pageTitle": "ราคาประเมิน {name}",
        "contact": "ติดต่อเรา",
        "contactDetail": "ยังไม่ได้กำหนดค่าเช่า กรุณาติดต่อร้าน",
        "unavailable": "ไม่สามารถโหลดข้อมูลรถได้ โปรดลองอีกครั้งภายหลัง",
        "perDay": "/ วัน"
    }
};
}),
];

//# sourceMappingURL=src_0whh20ag52tjk._.js.map