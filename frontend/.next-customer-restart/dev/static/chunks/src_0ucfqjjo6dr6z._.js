(globalThis["TURBOPACK"] || (globalThis["TURBOPACK"] = [])).push([typeof document === "object" ? document.currentScript : undefined,
"[project]/src/components/catalog/inquiry-link.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "InquiryLink",
    ()=>InquiryLink
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$messages$2f$pricing$2e$json$2e5b$json$5d2e$cjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/messages/pricing.json.[json].cjs [app-client] (ecmascript)");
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
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("a", {
        href: href,
        onClick: select,
        className: "flex min-h-11 min-w-0 flex-1 items-center justify-center rounded-xl bg-[#d1ecff] px-3 py-2 text-center text-sm font-semibold text-[#123c50] hover:bg-[#b9e1fa] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087ea4]",
        children: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$messages$2f$pricing$2e$json$2e5b$json$5d2e$cjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].vi.contact
    }, void 0, false, {
        fileName: "[project]/src/components/catalog/inquiry-link.tsx",
        lineNumber: 17,
        columnNumber: 10
    }, this);
}
_c = InquiryLink;
var _c;
__turbopack_context__.k.register(_c, "InquiryLink");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/messages/pricing.json.[json].cjs [app-client] (ecmascript)", ((__turbopack_context__, module, exports) => {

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
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
]);

//# sourceMappingURL=src_0ucfqjjo6dr6z._.js.map