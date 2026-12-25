module.exports = [
"[externals]/next/dist/shared/lib/no-fallback-error.external.js [external] (next/dist/shared/lib/no-fallback-error.external.js, cjs)", ((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/shared/lib/no-fallback-error.external.js", () => require("next/dist/shared/lib/no-fallback-error.external.js"));

module.exports = mod;
}),
"[project]/src/app/xe/page.tsx [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>CatalogPage,
    "dynamic",
    ()=>dynamic
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/rsc/react-jsx-dev-runtime.js [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$catalog$2f$catalog$2d$list$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/catalog/catalog-list.tsx [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$catalog$2f$api$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/catalog/api.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$react$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.react-server.js [app-rsc] (ecmascript)");
;
;
;
;
const dynamic = "force-dynamic";
function one(value) {
    return Array.isArray(value) ? value[0] : value;
}
async function CatalogPage({ searchParams }) {
    const input = await searchParams;
    const familyValue = one(input.family);
    const family = familyValue === "Motorcycle" || familyValue === "Car" ? familyValue : undefined;
    const categoryCode = one(input.categoryCode);
    const brandCode = one(input.brandCode);
    const search = one(input.q);
    const pageValue = Number(one(input.page) ?? "1");
    const page = Number.isInteger(pageValue) && pageValue > 0 ? pageValue : 1;
    const [facetsResult, modelsResult] = await Promise.all([
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$catalog$2f$api$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getCatalogFacets"])(family),
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$catalog$2f$api$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["getCatalogModels"])({
            family,
            categoryCode,
            brandCode,
            search,
            page
        })
    ]);
    const query = new URLSearchParams();
    if (family) query.set("family", family);
    if (categoryCode) query.set("categoryCode", categoryCode);
    if (brandCode) query.set("brandCode", brandCode);
    if (search) query.set("q", search);
    const title = family === "Motorcycle" ? "Khám phá xe máy" : family === "Car" ? "Khám phá ô tô" : "Khám phá các dòng xe";
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
        id: "main-content",
        className: "bg-[#f5faff] text-[#001e2c]",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                className: "bg-gradient-to-br from-[#e9f5ff] via-[#f5faff] to-[#d1ecff]",
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "mx-auto max-w-7xl px-4 pb-14 pt-8 sm:px-8 lg:px-12 lg:pb-20 lg:pt-12",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("nav", {
                            "aria-label": "Đường dẫn",
                            className: "flex items-center gap-2 text-sm text-[#3f484e]",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$react$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["default"], {
                                    href: "/",
                                    className: "hover:text-[#087ea4]",
                                    children: "Trang chủ"
                                }, void 0, false, {
                                    fileName: "[project]/src/app/xe/page.tsx",
                                    lineNumber: 26,
                                    columnNumber: 94
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    "aria-hidden": "true",
                                    children: "/"
                                }, void 0, false, {
                                    fileName: "[project]/src/app/xe/page.tsx",
                                    lineNumber: 26,
                                    columnNumber: 158
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    "aria-current": "page",
                                    children: title
                                }, void 0, false, {
                                    fileName: "[project]/src/app/xe/page.tsx",
                                    lineNumber: 26,
                                    columnNumber: 191
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/app/xe/page.tsx",
                            lineNumber: 26,
                            columnNumber: 7
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "mt-8 max-w-2xl",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                    className: "text-xs font-bold tracking-[.15em] text-[#087ea4]",
                                    children: "HÀNH TRÌNH CÙNG SANGRENTAL"
                                }, void 0, false, {
                                    fileName: "[project]/src/app/xe/page.tsx",
                                    lineNumber: 27,
                                    columnNumber: 39
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                                    className: "mt-3 text-3xl font-extrabold tracking-tight sm:text-5xl",
                                    children: title
                                }, void 0, false, {
                                    fileName: "[project]/src/app/xe/page.tsx",
                                    lineNumber: 27,
                                    columnNumber: 134
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                    className: "mt-4 text-sm leading-7 text-[#3f484e] sm:text-base",
                                    children: "Tìm phương tiện phù hợp để khám phá Đà Nẵng theo cách của bạn."
                                }, void 0, false, {
                                    fileName: "[project]/src/app/xe/page.tsx",
                                    lineNumber: 27,
                                    columnNumber: 218
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/app/xe/page.tsx",
                            lineNumber: 27,
                            columnNumber: 7
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("nav", {
                            "aria-label": "Loại phương tiện",
                            className: "mt-7 flex flex-wrap gap-2",
                            children: [
                                {
                                    label: "Tất cả",
                                    href: "/xe",
                                    active: !family
                                },
                                {
                                    label: "Xe máy",
                                    href: "/xe?family=Motorcycle",
                                    active: family === "Motorcycle"
                                },
                                {
                                    label: "Ô tô",
                                    href: "/xe?family=Car",
                                    active: family === "Car"
                                }
                            ].map((item)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$react$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["default"], {
                                    href: item.href,
                                    "aria-current": item.active ? "page" : undefined,
                                    className: `rounded-full px-5 py-2.5 text-sm font-semibold ${item.active ? "bg-[#087ea4] text-white shadow-sm" : "bg-white text-[#006483] hover:bg-[#d1ecff]"}`,
                                    children: item.label
                                }, item.href, false, {
                                    fileName: "[project]/src/app/xe/page.tsx",
                                    lineNumber: 28,
                                    columnNumber: 299
                                }, this))
                        }, void 0, false, {
                            fileName: "[project]/src/app/xe/page.tsx",
                            lineNumber: 28,
                            columnNumber: 7
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/app/xe/page.tsx",
                    lineNumber: 25,
                    columnNumber: 86
                }, this)
            }, void 0, false, {
                fileName: "[project]/src/app/xe/page.tsx",
                lineNumber: 25,
                columnNumber: 5
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "mx-auto max-w-7xl px-4 pb-16 sm:px-8 lg:px-12",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "relative -mt-6",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$catalog$2f$catalog$2d$list$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["CatalogFilters"], {
                            facets: facetsResult.data ?? {
                                categories: [],
                                brands: []
                            },
                            family: family,
                            categoryCode: categoryCode,
                            brandCode: brandCode,
                            search: search
                        }, void 0, false, {
                            fileName: "[project]/src/app/xe/page.tsx",
                            lineNumber: 30,
                            columnNumber: 100
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/src/app/xe/page.tsx",
                        lineNumber: 30,
                        columnNumber: 68
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("section", {
                        className: "mt-12",
                        "aria-labelledby": "catalog-heading",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "mb-6",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                        className: "text-xs font-bold tracking-[.15em] text-[#087ea4]",
                                        children: "LỰA CHỌN CHO HÀNH TRÌNH"
                                    }, void 0, false, {
                                        fileName: "[project]/src/app/xe/page.tsx",
                                        lineNumber: 30,
                                        columnNumber: 350
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                        id: "catalog-heading",
                                        className: "mt-2 text-2xl font-bold tracking-tight sm:text-3xl",
                                        children: "Danh sách phương tiện"
                                    }, void 0, false, {
                                        fileName: "[project]/src/app/xe/page.tsx",
                                        lineNumber: 30,
                                        columnNumber: 442
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/app/xe/page.tsx",
                                lineNumber: 30,
                                columnNumber: 328
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$catalog$2f$catalog$2d$list$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["CatalogResults"], {
                                result: modelsResult.data,
                                unavailable: facetsResult.unavailable || modelsResult.unavailable
                            }, void 0, false, {
                                fileName: "[project]/src/app/xe/page.tsx",
                                lineNumber: 30,
                                columnNumber: 562
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$catalog$2f$catalog$2d$list$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["CatalogPagination"], {
                                page: page,
                                hasNext: modelsResult.data?.hasNext ?? false,
                                query: query.toString()
                            }, void 0, false, {
                                fileName: "[project]/src/app/xe/page.tsx",
                                lineNumber: 30,
                                columnNumber: 674
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/app/xe/page.tsx",
                        lineNumber: 30,
                        columnNumber: 267
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/app/xe/page.tsx",
                lineNumber: 30,
                columnNumber: 5
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/src/app/xe/page.tsx",
        lineNumber: 24,
        columnNumber: 10
    }, this);
}
}),
"[project]/src/app/xe/page.tsx [app-rsc] (ecmascript, Next.js Server Component)", (function(__turbopack_context__){

__turbopack_context__.n(__turbopack_context__.i("[project]/src/app/xe/page.tsx [app-rsc] (ecmascript)"));
}),
"[project]/src/components/catalog/catalog-card.tsx [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "CatalogCard",
    ()=>CatalogCard
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/rsc/react-jsx-dev-runtime.js [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$image$2d$component$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$export__Image__as__default$3e$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/image-component.js [app-rsc] (ecmascript) <export Image as default>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$react$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.react-server.js [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$catalog$2f$media$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/catalog/media.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$catalog$2f$money$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/catalog/money.ts [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$catalog$2f$inquiry$2d$link$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/catalog/inquiry-link.tsx [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$messages$2f$pricing$2e$json$2e5b$json$5d2e$cjs__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/messages/pricing.json.[json].cjs [app-rsc] (ecmascript)");
;
;
;
;
;
;
;
function CatalogCard({ model, compact = false }) {
    const imageUrl = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$catalog$2f$media$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["catalogMediaUrl"])(model.primaryImage.imageId, model.primaryImage.fileName);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("article", {
        className: "flex min-w-0 flex-col overflow-hidden rounded-3xl border border-border bg-white shadow-sm",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: `relative ${compact ? "h-48 sm:h-auto sm:aspect-[4/3]" : "aspect-[4/3]"} w-full shrink-0 overflow-hidden bg-muted`,
                children: [
                    imageUrl ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$image$2d$component$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__$3c$export__Image__as__default$3e$__["default"], {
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
                    }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "absolute inset-0 flex items-center justify-center text-sm text-muted-foreground",
                        children: "Ảnh đang chờ cấu hình"
                    }, void 0, false, {
                        fileName: "[project]/src/components/catalog/catalog-card.tsx",
                        lineNumber: 15,
                        columnNumber: 70
                    }, this),
                    model.isFeatured ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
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
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: `flex flex-1 flex-col ${compact ? "p-4 sm:p-5" : "p-5"}`,
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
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
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                        className: "mt-2 break-words text-xl font-bold text-foreground",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$react$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["default"], {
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
                    model.summary ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: "mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground",
                        children: model.summary
                    }, void 0, false, {
                        fileName: "[project]/src/components/catalog/catalog-card.tsx",
                        lineNumber: 21,
                        columnNumber: 24
                    }, this) : null,
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: "mt-auto pt-3 font-bold text-[#087ea4]",
                        children: model.dailyRate ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["Fragment"], {
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: "text-lg text-[#c62828]",
                                    children: (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$catalog$2f$money$2e$ts__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["formatVnd"])(model.dailyRate)
                                }, void 0, false, {
                                    fileName: "[project]/src/components/catalog/catalog-card.tsx",
                                    lineNumber: 22,
                                    columnNumber: 81
                                }, this),
                                " ",
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: "text-sm font-normal text-muted-foreground",
                                    children: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$messages$2f$pricing$2e$json$2e5b$json$5d2e$cjs__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["default"].vi.perDay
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
                        }, this) : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$messages$2f$pricing$2e$json$2e5b$json$5d2e$cjs__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["default"].vi.contact
                    }, void 0, false, {
                        fileName: "[project]/src/components/catalog/catalog-card.tsx",
                        lineNumber: 22,
                        columnNumber: 7
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: `gap-2 pt-3 ${compact ? "grid grid-cols-2" : "flex"}`,
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$catalog$2f$inquiry$2d$link$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["InquiryLink"], {
                                categoryCode: model.category.code,
                                modelName: model.displayName
                            }, void 0, false, {
                                fileName: "[project]/src/components/catalog/catalog-card.tsx",
                                lineNumber: 24,
                                columnNumber: 9
                            }, this),
                            process.env.BOOKING_UI_ENABLED === "true" ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$react$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["default"], {
                                href: `/dat-xe/${encodeURIComponent(model.code)}`,
                                className: "flex min-h-11 min-w-0 flex-1 items-center justify-center rounded-xl bg-[#087ea4] px-3 py-2 text-center text-sm font-semibold text-white",
                                children: "Đặt ngay"
                            }, void 0, false, {
                                fileName: "[project]/src/components/catalog/catalog-card.tsx",
                                lineNumber: 25,
                                columnNumber: 54
                            }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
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
"[project]/src/components/catalog/catalog-list.tsx [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "CatalogFilters",
    ()=>CatalogFilters,
    "CatalogPagination",
    ()=>CatalogPagination,
    "CatalogResults",
    ()=>CatalogResults
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/rsc/react-jsx-dev-runtime.js [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$react$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.react-server.js [app-rsc] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$catalog$2f$catalog$2d$card$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/catalog/catalog-card.tsx [app-rsc] (ecmascript)");
;
;
;
function CatalogFilters({ facets, family, categoryCode, brandCode, search }) {
    const visibleCategories = family ? facets.categories.filter((category)=>category.family === family) : facets.categories;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("form", {
        method: "get",
        className: "grid gap-4 rounded-2xl border border-[#bec8ce]/40 bg-white p-5 shadow-lg shadow-[#006483]/5 md:grid-cols-[1.2fr_1fr_1fr_auto] md:p-6",
        children: [
            family ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                type: "hidden",
                name: "family",
                value: family
            }, void 0, false, {
                fileName: "[project]/src/components/catalog/catalog-list.tsx",
                lineNumber: 10,
                columnNumber: 15
            }, this) : null,
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                className: "text-sm font-semibold text-[#123c50]",
                children: [
                    "Tìm mẫu xe",
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                        name: "q",
                        defaultValue: search,
                        className: "mt-2 min-h-11 w-full rounded-xl border border-transparent bg-[#e9f5ff] px-3 font-normal outline-none focus:ring-2 focus:ring-[#087ea4]",
                        placeholder: "Ví dụ: Vision, Corolla"
                    }, void 0, false, {
                        fileName: "[project]/src/components/catalog/catalog-list.tsx",
                        lineNumber: 11,
                        columnNumber: 71
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/components/catalog/catalog-list.tsx",
                lineNumber: 11,
                columnNumber: 5
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                className: "text-sm font-semibold text-[#123c50]",
                children: [
                    "Danh mục",
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("select", {
                        name: "categoryCode",
                        defaultValue: categoryCode,
                        className: "mt-2 min-h-11 w-full rounded-xl border border-transparent bg-[#e9f5ff] px-3 font-normal outline-none focus:ring-2 focus:ring-[#087ea4]",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                value: "",
                                children: "Tất cả"
                            }, void 0, false, {
                                fileName: "[project]/src/components/catalog/catalog-list.tsx",
                                lineNumber: 12,
                                columnNumber: 272
                            }, this),
                            visibleCategories.map((category)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                    value: category.code,
                                    children: category.name
                                }, category.code, false, {
                                    fileName: "[project]/src/components/catalog/catalog-list.tsx",
                                    lineNumber: 12,
                                    columnNumber: 339
                                }, this))
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/catalog/catalog-list.tsx",
                        lineNumber: 12,
                        columnNumber: 69
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/components/catalog/catalog-list.tsx",
                lineNumber: 12,
                columnNumber: 5
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                className: "text-sm font-semibold text-[#123c50]",
                children: [
                    "Thương hiệu",
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("select", {
                        name: "brandCode",
                        defaultValue: brandCode,
                        className: "mt-2 min-h-11 w-full rounded-xl border border-transparent bg-[#e9f5ff] px-3 font-normal outline-none focus:ring-2 focus:ring-[#087ea4]",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                value: "",
                                children: "Tất cả"
                            }, void 0, false, {
                                fileName: "[project]/src/components/catalog/catalog-list.tsx",
                                lineNumber: 13,
                                columnNumber: 269
                            }, this),
                            facets.brands.map((brand)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("option", {
                                    value: brand.code,
                                    children: brand.name
                                }, brand.code, false, {
                                    fileName: "[project]/src/components/catalog/catalog-list.tsx",
                                    lineNumber: 13,
                                    columnNumber: 329
                                }, this))
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/catalog/catalog-list.tsx",
                        lineNumber: 13,
                        columnNumber: 72
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/components/catalog/catalog-list.tsx",
                lineNumber: 13,
                columnNumber: 5
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                className: "min-h-11 self-end rounded-xl bg-[#087ea4] px-6 py-3 font-semibold text-white hover:bg-[#006483]",
                children: "Lọc xe"
            }, void 0, false, {
                fileName: "[project]/src/components/catalog/catalog-list.tsx",
                lineNumber: 14,
                columnNumber: 5
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/src/components/catalog/catalog-list.tsx",
        lineNumber: 9,
        columnNumber: 10
    }, this);
}
function CatalogResults({ result, unavailable }) {
    if (unavailable) return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "rounded-2xl border border-dashed border-border bg-white p-8 text-center text-muted-foreground",
        children: "Danh mục tạm thời chưa kết nối được. Vui lòng thử lại sau."
    }, void 0, false, {
        fileName: "[project]/src/components/catalog/catalog-list.tsx",
        lineNumber: 19,
        columnNumber: 27
    }, this);
    if (!result || result.items.length === 0) return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "rounded-2xl border border-dashed border-border bg-white p-8 text-center text-muted-foreground",
        children: "Chưa có mẫu xe phù hợp với bộ lọc hiện tại."
    }, void 0, false, {
        fileName: "[project]/src/components/catalog/catalog-list.tsx",
        lineNumber: 20,
        columnNumber: 52
    }, this);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "grid gap-5 sm:grid-cols-2 lg:grid-cols-3",
        children: result.items.map((model)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$catalog$2f$catalog$2d$card$2e$tsx__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["CatalogCard"], {
                model: model
            }, model.code, false, {
                fileName: "[project]/src/components/catalog/catalog-list.tsx",
                lineNumber: 21,
                columnNumber: 95
            }, this))
    }, void 0, false, {
        fileName: "[project]/src/components/catalog/catalog-list.tsx",
        lineNumber: 21,
        columnNumber: 10
    }, this);
}
function CatalogPagination({ page, hasNext, query }) {
    const previous = page > 1 ? `/xe?${new URLSearchParams({
        ...Object.fromEntries(new URLSearchParams(query)),
        page: String(page - 1)
    })}` : null;
    const next = hasNext ? `/xe?${new URLSearchParams({
        ...Object.fromEntries(new URLSearchParams(query)),
        page: String(page + 1)
    })}` : null;
    if (!previous && !next) return null;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])("nav", {
        "aria-label": "Phân trang danh mục",
        className: "flex justify-center gap-3 pt-8",
        children: [
            previous ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$react$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["default"], {
                href: previous,
                className: "rounded-xl border border-border bg-white px-4 py-2 font-semibold",
                children: "Trang trước"
            }, void 0, false, {
                fileName: "[project]/src/components/catalog/catalog-list.tsx",
                lineNumber: 28,
                columnNumber: 103
            }, this) : null,
            next ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$react$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["default"], {
                href: next,
                className: "rounded-xl bg-primary px-4 py-2 font-semibold text-primary-foreground",
                children: "Trang sau"
            }, void 0, false, {
                fileName: "[project]/src/components/catalog/catalog-list.tsx",
                lineNumber: 28,
                columnNumber: 236
            }, this) : null
        ]
    }, void 0, true, {
        fileName: "[project]/src/components/catalog/catalog-list.tsx",
        lineNumber: 28,
        columnNumber: 10
    }, this);
}
}),
"[project]/src/components/catalog/inquiry-link.tsx [app-rsc] (client reference proxy)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "InquiryLink",
    ()=>InquiryLink
]);
// This file is generated by next-core EcmascriptClientReferenceModule.
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$server$2d$dom$2d$turbopack$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/rsc/react-server-dom-turbopack-server.js [app-rsc] (ecmascript)");
;
const InquiryLink = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$rsc$2f$react$2d$server$2d$dom$2d$turbopack$2d$server$2e$js__$5b$app$2d$rsc$5d$__$28$ecmascript$29$__["registerClientReference"])(function() {
    throw new Error("Attempted to call InquiryLink() from the server but InquiryLink is on the client. It's not possible to invoke a client function from the server, it can only be rendered as a Component or passed to props of a Client Component.");
}, "[project]/src/components/catalog/inquiry-link.tsx", "InquiryLink");
}),
"[project]/src/components/catalog/inquiry-link.tsx [app-rsc] (ecmascript)", ((__turbopack_context__) => {
"use strict";

var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$catalog$2f$inquiry$2d$link$2e$tsx__$5b$app$2d$rsc$5d$__$28$client__reference__proxy$29$__ = __turbopack_context__.i("[project]/src/components/catalog/inquiry-link.tsx [app-rsc] (client reference proxy)");
;
__turbopack_context__.n(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$catalog$2f$inquiry$2d$link$2e$tsx__$5b$app$2d$rsc$5d$__$28$client__reference__proxy$29$__);
}),
"[project]/src/lib/catalog/media.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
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
"[project]/src/lib/catalog/money.ts [app-rsc] (ecmascript)", ((__turbopack_context__) => {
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
"[project]/src/messages/pricing.json.[json].cjs [app-rsc] (ecmascript)", ((__turbopack_context__, module, exports) => {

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

//# sourceMappingURL=%5Broot-of-the-server%5D__1dc1caozzxoeh._.js.map