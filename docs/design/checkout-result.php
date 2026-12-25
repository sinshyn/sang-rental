<?php

/**
 * View: Kết quả thanh toán
 * - Cấu trúc/logic PHP giữ nguyên 100% theo file gốc (doc 1).
 * - Giao diện (CSS/markup) được đổi theo thiết kế mới (doc 2), có scope riêng
 *   trong class .checkout-result-wrap để không ảnh hưởng layout chung của site.
 */

// Hàm đọc số tiền bằng chữ (tiếng Việt) — chỉ khai báo nếu chưa tồn tại ở nơi khác
if (!function_exists('read_three_digits_vn')) {
  function read_three_digits_vn($number, $groupIndex = 0, $groupCount = 1)
  {
    $ones = array('không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín');
    $hundred  = (int)($number / 100);
    $remainder = $number % 100;
    $ten      = (int)($remainder / 10);
    $unit     = $remainder % 10;

    $text = '';

    if ($hundred > 0) {
      $text .= $ones[$hundred] . ' trăm';
      if ($remainder > 0 && $ten == 0) {
        $text .= ' lẻ';
      }
    } elseif ($groupIndex < $groupCount - 1 && $remainder > 0) {
      $text .= 'không trăm';
      if ($ten == 0) {
        $text .= ' lẻ';
      }
    }

    if ($ten >= 2) {
      $text .= ' ' . $ones[$ten] . ' mươi';
      if ($unit == 1) {
        $text .= ' mốt';
      } elseif ($unit == 5) {
        $text .= ' lăm';
      } elseif ($unit > 0) {
        $text .= ' ' . $ones[$unit];
      }
    } elseif ($ten == 1) {
      $text .= ' mười';
      if ($unit == 1) {
        $text .= ' một';
      } elseif ($unit == 5) {
        $text .= ' lăm';
      } elseif ($unit > 0) {
        $text .= ' ' . $ones[$unit];
      }
    } elseif ($ten == 0 && $unit > 0) {
      $text .= ' ' . $ones[$unit];
    }

    return trim($text);
  }
}

if (!function_exists('number_to_vietnamese_words')) {
  function number_to_vietnamese_words($number)
  {
    $number = (int) $number;
    if ($number == 0) {
      return 'Không đồng';
    }

    $negative = false;
    if ($number < 0) {
      $negative = true;
      $number = abs($number);
    }

    $units = array('', ' nghìn', ' triệu', ' tỷ', ' nghìn tỷ', ' triệu tỷ');

    $groups = array();
    $n = $number;
    while ($n > 0) {
      $groups[] = $n % 1000;
      $n = (int) ($n / 1000);
    }
    $groupCount = count($groups);

    $parts = array();
    for ($i = $groupCount - 1; $i >= 0; $i--) {
      $group = $groups[$i];
      if ($group == 0) {
        continue;
      }
      $parts[] = read_three_digits_vn($group, $i, $groupCount) . $units[$i];
    }

    $result = ucfirst(trim(implode(' ', $parts)));
    if ($negative) {
      $result = 'Âm ' . $result;
    }
    return $result . ' đồng';
  }
}

// Set timezone Việt Nam
date_default_timezone_set('Asia/Ho_Chi_Minh');

// Tính sẵn số giây còn lại tới hạn thanh toán dựa trên đồng hồ SERVER
$__deadline_seconds = 30 * 60; // 30 phút
$__deadline_ts = (int) $order['created'] + $__deadline_seconds;
$__remaining_seconds = max(0, $__deadline_ts - time());
?>

<style>
  .site-header {
    transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
    padding-top: 1rem;
    padding-bottom: 0.5rem;
  }

  .glass-nav {
    background: linear-gradient(135deg, rgba(232, 241, 255, 0.85) 0%, rgba(245, 250, 255, 0.8) 100%);
    border: 1px solid rgba(13, 79, 201, 0.08);
    border-radius: 9999px;
    width: 95%;
    max-width: var(--container-max-width);
    margin: 0 auto;
    padding: 0 1rem;
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
    box-shadow: 0 10px 30px rgba(13, 79, 201, 0.1), inset 0 1px 0 rgba(255, 255, 255, 0.8);
    transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
  }

  .desktop.navbar-nav {
    background: transparent;
    border: none;
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
    box-shadow: none;
    border-radius: 99px;
  }

  .nav-link-custom {
    color: var(--on-surface, #1f2937);
  }

  .nav-link-custom:hover,
  .nav-link-custom.active {
    color: var(--bs-primary);
  }

  .search-input {
    color: var(--on-surface, #1f2937);
  }

  .search-input::placeholder {
    color: rgba(31, 41, 55, 0.65);
  }

  .scrolled .site-header {
    padding-top: 1.5rem;
  }

  .scrolled .glass-nav {
    background: linear-gradient(135deg, rgba(232, 241, 255, 0.7) 0%, rgba(245, 250, 255, 0.6) 100%);
  }

  .brand-text {
    color: var(--span-color);
  }
</style>

<style>
  @import url('https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&display=swap');

  .box-warpper {
    background: #eef1f6;
    padding: 0;
  }



  .checkout-result-wrap {
    --brand: #2f6fed;
    --brand-dark: #1c4fce;
    --ink: #1b2436;
    --muted: #7c8698;
    --line: #e7eaf0;
    --bg: #eef1f6;
    --card: #ffffff;
    --radius: 18px;
    background: var(--bg);
    color: var(--ink);
    padding: 40px 0;
  }



  .checkout-result-wrap {
    font-family: "Be Vietnam Pro", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    box-sizing: border-box;
  }

  .checkout-result-wrap h2.page-title {
    font-size: 1.4rem;
    font-weight: 800;
    margin-bottom: 20px;
  }

  .checkout-result-wrap .panel {
    background: var(--card);
    border-radius: var(--radius);
    border: 1px solid var(--line);
    box-shadow: 0 1px 2px rgba(20, 30, 60, 0.04);
  }

  /* ---- Left panel ---- */
  .checkout-result-wrap .left-panel {
    padding: 34px 34px 30px;
  }

  .checkout-result-wrap .success-icon {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background: var(--accent);
    display: flex;
    align-items: center;
    justify-content: center;
    color: #fff;
    font-size: 26px;
    box-shadow: 0 0 0 8px rgba(220, 252, 231, 0.8);
    flex-shrink: 0;
  }

  .checkout-result-wrap .thanks-title {
    font-size: clamp(1rem, 0.85rem + 0.8vw, 1.25rem);
    font-weight: 800;
    margin-bottom: 2px;
    letter-spacing: -0.02em;
  }

  .checkout-result-wrap .thanks-sub {
    color: var(--muted);
    font-size: 0.85rem;
  }

  .checkout-result-wrap .order-code-box {
    background: #f6f8fc;
    border: 1px solid var(--line);
    border-radius: 14px;
    padding: 16px 18px;
    display: flex;
    align-items: center;
    gap: 14px;
  }

  .checkout-result-wrap .order-code-icon {
    color: var(--brand);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 3rem;
    flex-shrink: 0;
  }

  .checkout-result-wrap .order-code-label {
    font-size: 0.78rem;
    color: var(--muted);
    margin-bottom: 2px;
  }

  .checkout-result-wrap .order-code-value {
    font-size: 1.25rem;
    font-weight: 800;
    color: var(--brand-dark);
    letter-spacing: 0.02em;
  }

  .checkout-result-wrap .order-code-date {
    font-size: 0.78rem;
    color: var(--muted);
    margin-top: 2px;
  }

  .checkout-result-wrap .section-title {
    display: flex;
    align-items: center;
    gap: 8px;
    font-weight: 700;
    font-size: 1.25rem;
    margin: 26px 0 14px;
  }

  .checkout-result-wrap .section-title i {
    color: var(--brand);
    font-size: 1rem;
  }

  .checkout-result-wrap .info-row {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    padding: 11px 0;
    border-bottom: 1px dashed var(--line);
    font-size: 0.9rem;
  }

  .checkout-result-wrap .info-row:last-child {
    border-bottom: none;
  }

  .checkout-result-wrap .info-left {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-shrink: 0;
  }

  .checkout-result-wrap .info-icon {
    width: 30px;
    height: 30px;
    border-radius: 8px;
    background: #f0f3fa;
    color: var(--brand);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 0.85rem;
    flex-shrink: 0;
    line-height: 1;
  }

  .checkout-result-wrap .info-label {
    color: var(--muted);
    line-height: 1.3;
  }

  .checkout-result-wrap .info-value {
    font-weight: 600;
    color: var(--ink);
    text-align: right;
    flex: 1;
    align-self: center;
    overflow-wrap: break-word;
    word-break: break-word;
    min-width: 0;
    /* bắt buộc để flex item chịu co lại và wrap thay vì tràn */
  }

  .checkout-result-wrap .order-items {
    margin-top: 4px;
  }

  .checkout-result-wrap .order-col-labels {
    display: grid;
    grid-template-columns: 1fr 110px 80px 130px;
    gap: 12px;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--line);
    font-size: 0.78rem;
    font-weight: 600;
    color: var(--muted);
    text-transform: uppercase;
    letter-spacing: 0.02em;
  }

  .checkout-result-wrap .order-col-labels .text-end {
    text-align: right;
  }

  .checkout-result-wrap .order-col-labels .text-center {
    text-align: center;
  }

  .checkout-result-wrap .order-item {
    display: grid;
    grid-template-columns: 1fr 110px 80px 130px;
    gap: 12px;
    align-items: center;
    padding: 14px 0;
    border-bottom: 1px solid var(--line);
    transition: background 0.15s ease;
  }

  .checkout-result-wrap .order-item:last-child {
    border-bottom: none;
  }

  .checkout-result-wrap .order-item:hover {
    background: #f8faff;
  }

  .checkout-result-wrap .col-product {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
  }

  .checkout-result-wrap .prod-thumb {
    width: 80px;
    height: 80px;
    border-radius: 10px;
    background: #f0f3fa;
    border: 1px solid var(--line);
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--brand);
    font-size: 1.1rem;
    flex-shrink: 0;
    overflow: hidden;
  }

  .checkout-result-wrap .prod-thumb img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .checkout-result-wrap .product-info-result {
    min-width: 0;
  }

  .checkout-result-wrap .prod-name {
    font-weight: 600;
    font-size: 0.88rem;
    color: var(--ink);
    line-height: 1.35;
    overflow-wrap: break-word;
  }

  .checkout-result-wrap .col-unit-price {
    text-align: right;
    font-size: 0.86rem;
    color: var(--muted);
    white-space: nowrap;
  }

  .checkout-result-wrap .col-qty {
    text-align: center;
    font-size: 0.88rem;
    color: var(--ink);
  }

  .checkout-result-wrap .col-total {
    text-align: right;
    font-weight: 700;
    font-size: 0.9rem;
    color: var(--ink);
    white-space: nowrap;
  }

  .checkout-result-wrap .col-total-wrap {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
  }

  .checkout-result-wrap .product-meta-mobile {
    display: none;
  }

  /* ---- Vùng kẹt: lg-only (992px–1199.98px), col-lg-7 nhưng container hẹp ---- */
  @media (min-width: 992px) and (max-width: 1199.98px) {

    .checkout-result-wrap .order-col-labels,
    .checkout-result-wrap .order-item {
      grid-template-columns: 1fr 84px 80px 96px;
      gap: 8px;
      font-size: 0.8rem;
    }

    .checkout-result-wrap .prod-thumb {
      width: 60px;
      height: 60px;
      font-size: 0.95rem;
    }

    .checkout-result-wrap .prod-name {
      font-size: 0.84rem;
    }

    .checkout-result-wrap .col-unit-price {
      font-size: 0.78rem;
    }

    .checkout-result-wrap .col-total {
      font-size: 0.84rem;
    }

    .checkout-result-wrap .left-panel {
      padding: 28px 24px 24px;
    }
  }

  /* ---- Tablet ngang / màn trung ---- */
  @media (max-width: 991.98px) and (min-width: 576px) {

    .checkout-result-wrap .order-col-labels,
    .checkout-result-wrap .order-item {
      grid-template-columns: 1fr 120px 120px 120px;
      gap: 8px;
      font-size: 0.82rem;
    }

    .checkout-result-wrap .prod-thumb {
      width: 60px;
      height: 60px;
      font-size: 1rem;
    }

    .checkout-result-wrap .col-unit-price {
      font-size: 0.8rem;
    }
  }

  /* ---- Mobile ---- */
  @media (max-width: 575.98px) {
    .checkout-result-wrap .order-col-labels {
      display: none;
    }

    .checkout-result-wrap .order-item {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      padding: 16px 0;
    }

    .checkout-result-wrap .col-unit-price,
    .checkout-result-wrap .col-total-wrap,
    .checkout-result-wrap .col-qty {
      display: none !important;
    }

    .checkout-result-wrap .col-product {
      flex: 1;
      align-items: flex-start;
      min-width: 0;
      gap: 8px;
    }

    .checkout-result-wrap .prod-thumb {
      width: 72px;
      height: 72px;
      border-radius: 12px;
    }

    .checkout-result-wrap .product-info-result {
      flex: 1;
      display: flex;
      flex-direction: column;
      min-width: 0;
    }

    .checkout-result-wrap .prod-name {
      font-size: 0.8rem;
    }

    .checkout-result-wrap .product-meta-mobile {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      justify-content: space-between;
      gap: 8px;
      font-size: 0.8rem;
      color: var(--muted);
      width: 100%;
    }

    .checkout-result-wrap .mobile-total {
      font-weight: 700;
      color: var(--ink);
      font-size: 0.92rem;
      white-space: nowrap;
    }
  }

  @media (max-width: 360px) {
    .checkout-result-wrap .prod-thumb {
      width: 60px;
      height: 60px;
    }

    .checkout-result-wrap .order-code-value {
      font-size: 1rem;
    }

    .checkout-result-wrap .order-code-icon {
      font-size: 2rem;
    }

    .checkout-result-wrap .invoice-title {
      font-size: 1.25rem !important;
    }
  }

  /* ─── POINT TOTAL ROW ─── */
  .checkout-result-wrap .point-total-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 8px 0;
    font-size: 0.9rem;
    color: #16a34a;
  }

  .checkout-result-wrap .point-total-row .point-total-label {
    font-weight: 600;
  }

  .checkout-result-wrap .point-total-row .point-total-value {
    font-weight: 700;
    font-size: 1rem;
  }

  .checkout-result-wrap .product-point-badge {
    display: block;
    color: #16a34a;
    font-size: 0.7rem;
    font-weight: 700;
    text-align: end;
  }

  .checkout-result-wrap .totals-box {
    padding-top: 6px;
  }

  .checkout-result-wrap .totals-row {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 12px;
    padding: 9px 0;
    font-size: 0.9rem;
    color: var(--muted);
  }

  .checkout-result-wrap .totals-row>span:first-child {
    flex-shrink: 0;
  }

  .checkout-result-wrap .totals-row>span:last-child {
    text-align: right;
  }

  .checkout-result-wrap .totals-row.grand {
    border-top: 1px solid var(--line);
    margin-top: 4px;
    padding-top: 14px;
    font-size: 1.25rem;
    font-weight: 800;
    color: var(--ink);
  }

  .checkout-result-wrap .totals-row.grand .amount {
    color: var(--error);
  }

  /* ---- Right panel (receipt style) ---- */
  .checkout-result-wrap .right-panel-outer {
    position: relative;
    margin: 0;
  }

  .checkout-result-wrap .right-panel {
    padding: 34px;
    position: relative;
    overflow: visible;
  }

  .checkout-result-wrap .right-panel::before,
  .checkout-result-wrap .right-panel::after {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    height: 16px;
    background-image: radial-gradient(circle at 10px 8px, var(--bg) 8px, transparent 8.5px);
    background-size: 20px 16px;
    background-repeat: repeat-x;
    background-position: left top;
    z-index: 3;
  }

  .checkout-result-wrap .right-panel::before {
    top: -9px;
  }

  .checkout-result-wrap .right-panel::after {
    bottom: -9px;
    transform: rotate(180deg);
  }

  .checkout-result-wrap .tear-line {
    border-top: 1.5px dashed #c9d0dc;
    margin: 10px auto;
  }

  .checkout-result-wrap .invoice-title {
    text-align: center;
    font-weight: 800;
    font-size: 1.5rem;
    letter-spacing: 0.03em;
    padding: 6px 0;
  }

  .checkout-result-wrap .pay-note {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    color: var(--muted);
    font-size: 0.85rem;
    margin-bottom: 16px;
  }

  .checkout-result-wrap .amount-box {
    background: var(--surface);
    border: 1px solid #dce6fb;
    border-radius: 14px;
    text-align: center;
    padding: 16px;
    margin-bottom: 26px;
  }

  .checkout-result-wrap .amount-box .lbl {
    font-size: 0.8rem;
    color: var(--muted);
  }

  .checkout-result-wrap .amount-box .val {
    font-size: 2rem;
    font-weight: 800;
    color: var(--brand-dark);
    letter-spacing: -0.01em;
  }

  .checkout-result-wrap .amount-box .in-words {
    font-size: 0.78rem;
    color: var(--muted);
  }

  .checkout-result-wrap .qr-section-title {
    text-align: center;
    font-weight: 700;
    font-size: 0.82rem;
    letter-spacing: 0.06em;
    color: var(--ink);
    margin: 16px auto;
  }

  .checkout-result-wrap .qr-frame {
    border: 1px solid var(--line);
    border-radius: 16px;
    padding: 20px 0 10px;
    display: flex;
    flex-direction: column;
    align-items: center;
    margin: 0 auto 18px;
    max-width: 320px;
  }

  .checkout-result-wrap .qr-brand-row {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-bottom: 12px;
    font-weight: 800;
    font-size: 1rem;
  }

  .checkout-result-wrap .qr-brand-row .v-red {
    color: #e21f26;
  }

  .checkout-result-wrap .qr-brand-row .qr-blue {
    color: #1c4fce;
  }

  .checkout-result-wrap .qr-img-wrap {
    /* width: 220px;
    height: 220px; */
    background: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .checkout-result-wrap .qr-img-wrap img {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }

  .checkout-result-wrap .bank-info .info-row {
    padding: 10px 0;
    font-size: 0.86rem;
  }



  .checkout-result-wrap .secure-note {
    display: flex;
    gap: 8px;
    align-items: center;
    justify-content: center;
    font-size: 0.85rem;
    color: var(--muted);
    padding-top: 2px;
  }

  .checkout-result-wrap .secure-note i {
    color: var(--brand);
    margin-top: 2px;
    font-size: 1rem;
  }

  .btn-brand {
    background: var(--bs-primary);
    border: none;
    color: #fff;
    font-weight: 600;
    padding: 12px 18px;
    border-radius: 99px;
    font-size: 0.92rem;
  }

  .btn-brand:hover {
    background: var(--primary);
    color: #fff;
  }

  .btn-outline-brand {
    border: 1px solid var(--bs-primary);
    color: var(--bs-primary);
    font-weight: 600;
    padding: 12px 18px;
    border-radius: 99px;
    font-size: 0.92rem;
    background: #fff;
  }

  .btn-outline-brand:hover {
    background: var(--outline);
    color: var(--on-surface);
    border: 1px solid var(--outline);
  }

  @media (max-width: 991.98px) {

    .checkout-result-wrap .left-panel,
    .checkout-result-wrap .right-panel {
      padding: 24px 12px;
    }

    .checkout-result-wrap .row.g-4 {
      display: flex;
      flex-direction: column;
    }

    .checkout-result-wrap .col-xl-5.col-lg-5 {
      order: 1;
      /* Đẩy khối QR/hóa đơn lên trước */
    }

    .checkout-result-wrap .col-xl-7.col-lg-7 {
      order: 2;
      /* Đẩy khối thông tin đơn hàng xuống sau */
    }
  }

  @media (max-width: 560px) {
    .checkout-result-wrap .info-left {
      display: flex;
      align-items: center;
      gap: 4px;
      flex-shrink: 0;
      min-width: 0;
    }
  }
</style>
<style>
  .checkout-result-wrap .payment-deadline-box {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    background: var(--surface);
    border: 1px solid #dce6fb;
    border-radius: 14px;
    padding: 14px 16px;
  }

  .checkout-result-wrap .payment-deadline-box i.deadline-icon {
    color: var(--brand);
    font-size: 1.1rem;
    margin-top: 2px;
    flex-shrink: 0;
  }

  .checkout-result-wrap .payment-deadline-box .deadline-content {
    min-width: 0;
  }

  .checkout-result-wrap .payment-deadline-box .deadline-title {
    font-weight: 700;
    color: var(--brand-dark);
    font-size: 0.92rem;
    margin-bottom: 2px;
  }

  .checkout-result-wrap .payment-deadline-box .deadline-title #deadline-countdown {
    font-variant-numeric: tabular-nums;
  }

  .checkout-result-wrap .payment-deadline-box .deadline-sub {
    color: var(--muted);
    font-size: 0.82rem;
    line-height: 1.4;
  }

  /* Cảnh báo khi còn dưới 1 giờ */
  .checkout-result-wrap .payment-deadline-box.deadline-urgent {
    background: #fff1f0;
    border-color: #ffd6d3;
  }

  .checkout-result-wrap .payment-deadline-box.deadline-urgent .deadline-title,
  .checkout-result-wrap .payment-deadline-box.deadline-urgent i.deadline-icon {
    color: #e5484d;
  }

  @media (max-width: 480px) {
    .checkout-result-wrap .payment-deadline-box {
      padding: 12px 14px;
    }

    .checkout-result-wrap .payment-deadline-box .deadline-title {
      font-size: 0.86rem;
    }

    .checkout-result-wrap .payment-deadline-box .deadline-sub {
      font-size: 0.78rem;
    }
  }
</style>
<!-- popup thanh toán thành công  -->
<style>
  .payment-popup {
    position: fixed;
    inset: 0;
    background: rgba(15, 23, 42, 0.55);
    backdrop-filter: blur(3px);
    -webkit-backdrop-filter: blur(3px);
    z-index: 9999;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    opacity: 0;
    animation: popupFadeIn 0.25s ease forwards;
  }

  @keyframes popupFadeIn {
    from {
      opacity: 0;
    }

    to {
      opacity: 1;
    }
  }

  .payment-popup-box {
    position: relative;
    background: linear-gradient(180deg, #ffffff 0%, #f8fbff 100%);
    border-radius: 22px;
    padding: 32px 16px 20px;
    max-width: 420px;
    width: 100%;
    text-align: center;
    box-shadow: 0 25px 60px rgba(15, 23, 42, 0.35), 0 0 0 1px rgba(34, 197, 94, 0.08);
    transform: scale(0.85);
    opacity: 0;
    animation: popupPopIn 0.35s cubic-bezier(0.34, 1.56, 0.64, 1) 0.05s forwards;
  }

  @keyframes popupPopIn {
    to {
      transform: scale(1);
      opacity: 1;
    }
  }

  .payment-popup-close {
    position: absolute;
    top: 14px;
    right: 14px;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    border: none;
    background: #f1f5f9;
    color: #64748b;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 15px;
    cursor: pointer;
    transition: all 0.2s ease;
  }

  .payment-popup-close:hover {
    background: #e2e8f0;
    color: #1b2436;
    transform: rotate(90deg);
  }

  .warning-icon {
    width: 72px;
    height: 72px;
    border-radius: 50%;
    background: #FFF7E6;
    color: #FA8C16;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 34px;
  }

  .payment-popup .success-icon {
    width: 72px;
    height: 72px;
    border-radius: 50%;
    background: linear-gradient(135deg, #22c55e, #16a34a);
    display: flex;
    align-items: center;
    justify-content: center;
    color: #fff;
    font-size: 34px;
    box-shadow: 0 0 0 10px rgba(34, 197, 94, 0.12), 0 10px 25px rgba(22, 163, 74, 0.35);
    animation: popupIconPulse 0.6s ease 0.3s both;
  }

  @keyframes popupIconPulse {
    0% {
      transform: scale(0);
    }

    60% {
      transform: scale(1.15);
    }

    100% {
      transform: scale(1);
    }
  }

  .payment-popup .thanks-title {
    font-size: 1.2rem;
    font-weight: 700;
    margin-top: 6px;
  }

  .payment-popup .thanks-sub {
    font-size: 0.9rem;
  }

  @media (max-width: 480px) {

    .warning-icon {
      width: 70px;
      height: 55px;
      font-size: 28px;
    }

    .payment-popup .success-icon {
      width: 60px;
      height: 60px;
      font-size: 28px;
    }

  }
</style>
<style>
  .checkout-result-wrap .success-receipt {
    text-align: center;
    padding: 10px 4px 4px;
  }

  .checkout-result-wrap .success-receipt-icon {
    width: 84px;
    height: 84px;
    border-radius: 50%;
    background: linear-gradient(135deg, #22c55e, #16a34a);
    display: flex;
    align-items: center;
    justify-content: center;
    color: #fff;
    font-size: 2.4rem;
    margin: 0 auto 18px;
    box-shadow: 0 0 0 12px rgba(34, 197, 94, 0.12), 0 10px 25px rgba(22, 163, 74, 0.3);
  }

  .checkout-result-wrap .success-receipt-title {
    color: #16a34a;
    font-weight: 800;
    font-size: 1.5rem;
    letter-spacing: 0.02em;
    margin-bottom: 4px;
  }

  .checkout-result-wrap .success-receipt .tear-line {
    border-top: 1.5px dashed #86efac;
  }

  .checkout-result-wrap .receipt-row {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 14px 4px;
    border-bottom: 1px solid var(--line);
    text-align: left;
  }

  .checkout-result-wrap .receipt-row:last-of-type {
    border-bottom: none;
  }

  .checkout-result-wrap .receipt-row-icon {
    width: 42px;
    height: 42px;
    border-radius: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 1.1rem;
    flex-shrink: 0;
  }

  .checkout-result-wrap .receipt-row-icon.status {
    background: #dcfce7;
    color: #16a34a;
  }

  .checkout-result-wrap .receipt-row-icon.amount {
    background: #dbeafe;
    color: #2563eb;
  }

  .checkout-result-wrap .receipt-row-icon.txn {
    background: #ede9fe;
    color: #7c3aed;
  }

  .checkout-result-wrap .receipt-row-icon.time {
    background: #ffedd5;
    color: #ea580c;
  }

  .checkout-result-wrap .receipt-row-label {
    color: var(--muted);
    font-size: 0.9rem;
    flex: 1;
  }

  .checkout-result-wrap .receipt-row-value {
    font-weight: 800;
    font-size: 1rem;
    color: var(--ink);
    text-align: right;
  }

  .checkout-result-wrap .receipt-row-value.text-success {
    color: #16a34a;
  }

  .checkout-result-wrap .success-ready-box {
    display: flex;
    align-items: flex-start;
    gap: 14px;
    background: #f0fdf4;
    border: 1px solid #bbf7d0;
    border-radius: 16px;
    padding: 18px;
    margin-top: 18px;
    text-align: left;
  }

  .checkout-result-wrap .success-ready-icon {
    width: 44px;
    height: 44px;
    border-radius: 50%;
    background: #16a34a;
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 1.2rem;
    flex-shrink: 0;
  }

  .checkout-result-wrap .success-ready-title {
    font-weight: 800;
    color: #15803d;
    font-size: 0.95rem;
    margin-bottom: 4px;
  }

  .checkout-result-wrap .success-ready-sub {
    color: #4b7a5a;
    font-size: 0.85rem;
    line-height: 1.5;
  }

  .checkout-result-wrap .point-mobile {
    font-size: 0.75rem;
    color: #16a34a;
  }
</style>
<article class="box-warpper container-fluid pt-5 p-0">

  <section>
    <div class=" ">
      <div class="container">
        <div class="box-checkout checkout-result-wrap">
          <div class="row g-4">
            <!-- RIGHT: hóa đơn / QR thanh toán -->
            <div class="col-xl-5 col-lg-5 col-md-12">
              <div class="right-panel-outer">
                <div class="panel right-panel">

                  <?php if (!isset($order_paid_by_wallet) || !$order_paid_by_wallet): ?>
                    <?php $__show_qr = !$__order_cancelled && !$__sepay_paid; ?>
                    <?php if ($__show_qr): ?>
                      <div id="sepay-qr-view">
                        <div class="invoice-title">THÔNG TIN THANH TOÁN</div>

                        <div class="tear-line"></div>
                        <?php if (!isset($order_paid_by_wallet) || !$order_paid_by_wallet): ?>
                          <div class="payment-deadline-box" id="payment-deadline-box">
                            <i class="fa-regular fa-clock fa-beat deadline-icon"></i>
                            <div class="deadline-content">
                              <div class="deadline-title">Vui lòng thanh toán trong <span id="deadline-countdown">30:00</span></div>
                              <div class="deadline-sub">Đơn hàng sẽ tự động hủy nếu không nhận được thanh toán.</div>
                            </div>
                          </div>
                        <?php endif; ?>
                        <div class="tear-line"></div>

                        <div class="qr-section-title">VUI LÒNG QUÉT MÃ THANH TOÁN ĐỂ HOÀN TẤT ĐƠN HÀNG</div>

                        <div class="qr-frame">
                          <div class="qr-img-wrap">
                            <img id="img-qr-code" src="" class="img-responsive img-fluid" alt="Mã QR thanh toán">
                          </div>
                        </div>

                        <div class="pay-note">
                          <span>Vui lòng chuyển khoản theo thông tin bên dưới</span>
                        </div>

                        <div class="amount-box">
                          <div class="lbl">Số tiền thanh toán</div>
                          <div class="val"><?php echo formatRice($order['order_amount']); ?>&nbsp;₫</div>
                          <div class="in-words">Bằng chữ: <?php echo number_to_vietnamese_words($order['order_amount']); ?></div>
                        </div>

                        <div class="bank-info">
                          <div class="info-row">
                            <div class="info-left">
                              <div class="info-icon"><i class="fa-solid fa-building-columns"></i></div>
                              <div class="info-label">Ngân hàng</div>
                            </div>
                            <div class="info-value"><?php echo get_config_value('sepay_bank_code', ''); ?></div>
                          </div>
                          <div class="info-row">
                            <div class="info-left">
                              <div class="info-icon"><i class="fa-solid fa-user"></i></div>
                              <div class="info-label">Tên tài khoản</div>
                            </div>
                            <div class="info-value"><?php echo get_config_value('sepay_account_name', ''); ?></div>
                          </div>
                          <div class="info-row">
                            <div class="info-left">
                              <div class="info-icon"><i class="fa-solid fa-credit-card"></i></div>
                              <div class="info-label">Số tài khoản</div>
                            </div>
                            <div class="info-value"><?php echo get_config_value('sepay_account_number', ''); ?></div>
                          </div>
                          <div class="info-row">
                            <div class="info-left">
                              <div class="info-icon"><i class="fa-solid fa-pen-to-square"></i></div>
                              <div class="info-label">Nội dung</div>
                            </div>
                            <div class="info-value">Dat coc don hang <?php echo $order['order_code']; ?> <?php echo $order['order_phone']; ?></div>
                          </div>
                        </div>
                        <div class="tear-line"></div>
                        <div class="secure-note text-center">
                          <i class="fa-solid fa-file-shield"></i>
                          <span>Đơn hàng sẽ được xử lý sau khi hệ thống ghi nhận thanh toán.</span>
                        </div>
                      </div>
                    <?php endif; // end $__show_qr 
                    ?>

                    <?php if ($__order_cancelled): ?>
                      <div class="text-center" style="padding: 40px 20px;">
                        <div style="width: 80px;height: 80px;border-radius: 50%;background:#fee2e2;margin:0 auto 20px;display:flex;align-items:center;justify-content:center;">
                          <i class="fa-solid fa-xmark" style="color:#e5484d;font-size:40px;"></i>
                        </div>
                        <h3 style="color:#e5484d;font-weight:800;margin-bottom:10px;">ĐƠN HÀNG ĐÃ BỊ HỦY</h3>
                        <p style="color:#6b7280;margin-bottom:20px;">Đơn hàng <strong style="color:#1c4fce;"><?php echo $order['order_code']; ?></strong> đã bị hủy do hết thời gian thanh toán.</p>
                        <a href="<?php echo site_url(); ?>" class="btn btn-brand">Quay về trang chủ</a>
                      </div>
                    <?php endif; // end $__order_cancelled 
                    ?>

                    <div id="sepay-success-view" class="success-receipt" style="display:none;">
                      <div class="success-receipt-icon"><i class="fa-solid fa-check"></i></div>
                      <div class="success-receipt-title">THANH TOÁN THÀNH CÔNG</div>
                      <div class="tear-line"></div>

                      <div class="receipt-row">
                        <div class="receipt-row-icon status"><i class="fa-solid fa-circle-check"></i></div>
                        <div class="receipt-row-label">Trạng thái</div>
                        <div class="receipt-row-value text-success">Đã thanh toán</div>
                      </div>
                      <div class="receipt-row">
                        <div class="receipt-row-icon amount"><i class="fa-solid fa-wallet"></i></div>
                        <div class="receipt-row-label">Số tiền</div>
                        <div class="receipt-row-value text-danger"><?php echo formatRice($order['order_amount']); ?>&nbsp;₫</div>
                      </div>
                      <div class="receipt-row">
                        <div class="receipt-row-icon txn"><i class="fa-regular fa-file-lines"></i></div>
                        <div class="receipt-row-label">Mã đơn hàng</div>
                        <div class="receipt-row-value"><?php echo $order['order_code']; ?></div>
                      </div>
                      <div class="receipt-row">
                        <div class="receipt-row-icon time"><i class="fa-regular fa-calendar"></i></div>
                        <div class="receipt-row-label">Thời gian</div>
                        <div class="receipt-row-value" id="sepay-success-time"><?php echo vn_date($order['created'], 'd/m/Y H:i'); ?></div>
                      </div>

                      <!-- <div class="tear-line"></div> -->
                      <div class="success-ready-box">
                        <div class="success-ready-icon"><i class="fa-solid fa-box"></i></div>
                        <div>
                          <div class="success-ready-title">HÀNG ĐÃ SẴN SÀNG</div>
                          <div class="success-ready-sub">Đơn hàng của bạn đã sẵn sàng để giao.</div>
                        </div>
                      </div>
                    </div>

                  <?php else: ?>

                    <div class="success-receipt">
                      <div class="success-receipt-icon"><i class="fa-solid fa-check"></i></div>
                      <div class="success-receipt-title">THANH TOÁN THÀNH CÔNG</div>
                      <div class="tear-line"></div>

                      <div class="receipt-row">
                        <div class="receipt-row-icon status"><i class="fa-solid fa-circle-check"></i></div>
                        <div class="receipt-row-label">Trạng thái</div>
                        <div class="receipt-row-value text-success">Đã thanh toán</div>
                      </div>
                      <div class="receipt-row">
                        <div class="receipt-row-icon amount"><i class="fa-solid fa-wallet"></i></div>
                        <div class="receipt-row-label">Số tiền</div>
                        <div class="receipt-row-value text-danger"><?php echo formatRice($order['order_amount']); ?>&nbsp;₫</div>
                      </div>
                      <div class="receipt-row">
                        <div class="receipt-row-icon txn"><i class="fa-regular fa-file-lines"></i></div>
                        <div class="receipt-row-label">Mã đơn hàng</div>
                        <div class="receipt-row-value"><?php echo $order['order_code']; ?></div>
                      </div>
                      <div class="receipt-row">
                        <div class="receipt-row-icon time"><i class="fa-regular fa-calendar"></i></div>
                        <div class="receipt-row-label">Thời gian</div>
                        <div class="receipt-row-value"><?php echo vn_date($order['created'], 'd/m/Y H:i'); ?></div>
                      </div>

                      <!-- <div class="tear-line"></div> -->
                      <div class="success-ready-box">
                        <div class="success-ready-icon"><i class="fa-solid fa-box"></i></div>
                        <div>
                          <div class="success-ready-title">HÀNG ĐÃ SẴN SÀNG</div>
                          <div class="success-ready-sub">Đơn hàng của bạn đã sẵn sàng để giao.</div>
                        </div>
                      </div>
                    </div>
                  <?php endif; ?>
                </div>

              </div>
            </div>

            <!-- LEFT: thông tin đơn hàng -->
            <div class="col-xl-7 col-lg-7 col-md-12">
              <div class="panel left-panel">
                <?php
                $__wallet_paid = isset($order_paid_by_wallet) && $order_paid_by_wallet;
                $__sepay_paid  = isset($order['transaction_status']) && (int)$order['transaction_status'] === 1;
                $__order_cancelled = isset($order['transaction_status']) && (int)$order['transaction_status'] === -1;
                $__order_unpaid = !$__wallet_paid && !$__sepay_paid && !$__order_cancelled;
                ?>
                <?php if ($__order_unpaid): ?>
                  <div class="d-flex align-items-center gap-3">
                    <div class="warning-icon"><i class="fa-solid fa-hourglass-half fa-shake"></i></div>
                    <h3 class="thanks-title">Vui lòng thanh toán để hoàn tất đơn hàng!</h3>
                  </div>
                  <p class="thanks-sub my-3">
                    Sau khi hệ thống ghi nhận thanh toán thành công, chúng tôi sẽ gửi email xác nhận tới
                    <strong><?php echo isset($order['order_email']) ? $order['order_email'] : ''; ?></strong>.
                  </p>
                <?php endif; ?>

                <div class="order-code-box mb-1">
                  <div class="order-code-icon"><i class="fa-regular fa-file-lines"></i></div>
                  <div>
                    <div class="order-code-label">Mã đơn hàng</div>
                    <div class="order-code-value"><?php echo isset($order['order_code']) ? $order['order_code'] : ''; ?></div>
                    <div class="order-code-date">
                      Đặt hàng lúc <?php echo vn_date($order['created'], 'h:i A'); ?>, <?php echo vn_date($order['created'], 'd/m/Y'); ?>
                    </div>
                  </div>
                </div>

                <!-- <div class="section-title"><i class="fa-regular fa-pen-to-square"></i> Thông tin thanh toán</div>
                <div>
                  <div class="info-row">
                    <div class="info-left">
                      <div class="info-icon"><i class="fa-regular fa-user"></i></div>
                      <div class="info-label">Họ tên</div>
                    </div>
                    <div class="info-value"><?php echo isset($order['customer_full_name']) ? $order['customer_full_name'] : ''; ?></div>
                  </div>
                  <div class="info-row">
                    <div class="info-left">
                      <div class="info-icon"><i class="fa-regular fa-envelope"></i></div>
                      <div class="info-label">Email</div>
                    </div>
                    <div class="info-value"><?php echo isset($order['order_email']) ? $order['order_email'] : ''; ?></div>
                  </div>
                  <div class="info-row">
                    <div class="info-left">
                      <div class="info-icon"><i class="fa-solid fa-phone"></i></div>
                      <div class="info-label">Điện thoại</div>
                    </div>
                    <div class="info-value"><?php echo isset($order['customer_phone']) ? $order['customer_phone'] : ''; ?></div>
                  </div> -->

                <!--<h3 style="margin-bottom: 2px;">Ví thanh toán: <strong><?php echo display_badge(display_value_array($this->config->item('order_wallets_admin'), $order['order_wallet']), display_value_array($this->config->item('order_wallets_label'), $order['order_wallet'])); ?></strong></h3>-->

                <!-- <?php if ($order['order_wallet'] == 'BUY_DEBIT'): ?>
                    <div class="info-row">
                      <div class="info-left">
                        <div class="info-icon"><i class="fa-regular fa-credit-card"></i></div>
                        <div class="info-label">Hình thức thanh toán</div>
                      </div>
                      <div class="info-value"><?php echo display_value_array($this->config->item($order['forms_of_payment'], 'forms_of_payment'), 'title'); ?></div>
                    </div>
                  <?php endif; ?>

                  <?php if (isset($order['order_note']) && trim($order['order_note']) != ''): ?>
                    <div class="info-row">
                      <div class="info-left">
                        <div class="info-icon"><i class="fa-regular fa-note-sticky"></i></div>
                        <div class="info-label">Ghi chú</div>
                      </div>
                      <div class="info-value"><?php echo nl2br($order['order_note']); ?></div>
                    </div>
                  <?php endif; ?>
                </div> -->

                <div class="section-title"><i class="fa-solid fa-map-pin fa-xl" style="color: rgb(239, 31, 8);"></i> Thông tin giao hàng</div>
                <div>
                  <div class="info-row">
                    <div class="info-left">
                      <div class="info-icon"><i class="fa-regular fa-user"></i></div>
                      <div class="info-label">Họ tên</div>
                    </div>
                    <div class="info-value"><?php echo isset($order['order_full_name']) ? $order['order_full_name'] : ''; ?></div>
                  </div>
                  <div class="info-row">
                    <div class="info-left">
                      <div class="info-icon"><i class="fa-regular fa-envelope"></i></div>
                      <div class="info-label">Email</div>
                    </div>
                    <div class="info-value"><?php echo isset($order['order_email']) ? $order['order_email'] : ''; ?></div>
                  </div>
                  <div class="info-row">
                    <div class="info-left">
                      <div class="info-icon"><i class="fa-solid fa-phone"></i></div>
                      <div class="info-label">Điện thoại</div>
                    </div>
                    <div class="info-value"><?php echo isset($order['order_phone']) ? $order['order_phone'] : ''; ?></div>
                  </div>
                  <div class="info-row">
                    <div class="info-left">
                      <div class="info-icon"><i class="fa-solid fa-location-dot"></i></div>
                      <div class="info-label">Địa chỉ</div>
                    </div>
                    <div class="info-value"><?php echo isset($order['order_address']) ? $order['order_address'] : ''; ?></div>
                  </div>

                  <?php if (isset($order['invoice_required']) && $order['invoice_required'] == 1): ?>
                </div>

                <div class="section-title"><i class="fa-solid fa-file-invoice fa-xl" style="color: rgb(13, 79, 201);"></i> Thông tin xuất hóa đơn</div>
                <div>
                  <div class="info-row">
                    <div class="info-left">
                      <div class="info-icon"><i class="fa-solid fa-building"></i></div>
                      <div class="info-label">Tên công ty</div>
                    </div>
                    <div class="info-value"><?php echo isset($order['invoice_company_name']) ? htmlspecialchars($order['invoice_company_name']) : ''; ?></div>
                  </div>
                  <div class="info-row">
                    <div class="info-left">
                      <div class="info-icon"><i class="fa-solid fa-barcode"></i></div>
                      <div class="info-label">Mã số thuế</div>
                    </div>
                    <div class="info-value"><?php echo isset($order['invoice_tax_code']) ? htmlspecialchars($order['invoice_tax_code']) : ''; ?></div>
                  </div>
                  <div class="info-row">
                    <div class="info-left">
                      <div class="info-icon"><i class="fa-solid fa-envelope"></i></div>
                      <div class="info-label">Email công ty</div>
                    </div>
                    <div class="info-value"><?php echo isset($order['invoice_company_email']) ? htmlspecialchars($order['invoice_company_email']) : ''; ?></div>
                  </div>
                  <div class="info-row">
                    <div class="info-left">
                      <div class="info-icon"><i class="fa-solid fa-map-location-dot"></i></div>
                      <div class="info-label">Địa chỉ công ty</div>
                    </div>
                    <div class="info-value"><?php echo isset($order['invoice_company_address']) ? htmlspecialchars($order['invoice_company_address']) : ''; ?></div>
                  </div>
                <?php endif; ?>

                <div class="section-title"><i class="fa-solid fa-cart-shopping"></i> Thông tin đơn hàng</div>
                <div class="order-items">
                  <div class="order-col-labels">
                    <span>Sản phẩm</span>
                    <span class="text-end">Đơn giá</span>
                    <span class="text-center">Số lượng</span>
                    <span class="text-end">Thành tiền</span>
                  </div>

                  <?php foreach ($products as $product): ?>
                    <div class="order-item">
                      <div class="col-product">
                        <div class="prod-thumb">
                          <?php if (isset($product['img']) && trim($product['img']) != ''): ?>
                            <img class="img-fluid" src="<?php echo $product['img']; ?>" alt="<?php echo isset($product['name']) ? $product['name'] : ''; ?>">
                          <?php else: ?>
                            <i class="fa-solid fa-flask"></i>
                          <?php endif; ?>
                        </div>
                        <div class="product-info-result">
                          <div class="prod-name">
                            <?php echo isset($product['name']) ? $product['name'] : ''; ?>
                          </div>
                          <?php if (isset($product['color_name']) && !empty($product['color_name'])): ?>
                            <span class="product-color-badge" style="display: inline-flex; align-items: center; gap: 4px;">
                              <span style="width: 12px; height: 12px; border-radius: 50%; background-color: <?php echo htmlspecialchars($product['color_code']); ?>; border: 1px solid #ddd; display: inline-block;"></span>
                              <span style="font-size: 0.75rem;"><?php echo htmlspecialchars($product['color_name']); ?></span>
                              <?php if (isset($product['color_price_modifier']) && $product['color_price_modifier'] > 0): ?>
                                <span style="font-size: 0.7rem; color: #f06210;">(+<?php echo formatRice($product['color_price_modifier']); ?>₫)</span>
                              <?php endif; ?>

                            </span>
                          <?php endif; ?>
                          <div class="product-meta-mobile">
                            <div class="d-flex flex-column"><span><?php echo isset($product['price']) ? formatRice($product['price']) . '&nbsp;₫' : ''; ?> &times; <?php echo $product['quantity']; ?></span>
                              <?php if (isset($product['point']) && $product['point'] > 0): ?>
                                <span class="point-mobile"><?php echo formatRice((int)$product['point'] * (int)$product['quantity']); ?> PV</span>
                              <?php endif; ?>
                            </div>
                            <span class="mobile-total">
                              <?php echo formatRice($product['pay_cash']); ?>&nbsp;₫
                            </span>

                          </div>
                        </div>
                      </div>
                      <div class="col-unit-price"><?php echo isset($product['price']) ? formatRice($product['price']) . '&nbsp;₫' : ''; ?></div>
                      <div class="col-qty"><?php echo $product['quantity']; ?></div>
                      <div class="col-total-wrap">
                        <div class="col-total"><?php echo formatRice($product['pay_cash']); ?>&nbsp;₫</div>
                        <?php if (isset($product['point']) && $product['point'] > 0): ?>
                          <span class="product-point-badge"><?php echo formatRice((int)$product['point'] * (int)$product['quantity']); ?> PV</span>
                        <?php endif; ?>
                      </div>
                    </div>
                  <?php endforeach; ?>
                </div>

                <div class="totals-box">
                  <div class="totals-row">
                    <span>Tạm tính</span>
                    <span><?php echo formatRice($order['order_pay_cash']); ?>&nbsp;₫</span>
                  </div>
                  <div class="totals-row">
                    <span>Phí vận chuyển</span>
                    <!--<span><strong><?php echo $order['order_shipping'] > 0 ? formatRice($order['order_shipping']) . '&nbsp;₫' : 'Miễn phí'; ?></strong></span>-->
                    <span><strong>Miễn phí</strong></span>
                  </div>
                  <?php if ($order['order_discount'] > 0): ?>
                    <div class="totals-row">
                      <span>Giảm giá (<?php echo $order['order_discount_percent']; ?>%)</span>
                      <span><strong><?php echo formatRice($order['order_discount']) . '&nbsp;₫'; ?></strong></span>
                    </div>
                  <?php endif; ?>
                  <div class="totals-row grand">
                    <span>Tổng cộng</span>
                    <span class="amount" data-bs-toggle="tooltip" data-bs-placement="top" title="Tổng giá trị thanh toán">
                      <?php echo formatRice($order['order_amount']); ?>&nbsp;₫
                    </span>
                  </div>
                  <?php if (isset($order['order_point']) && $order['order_point'] > 0): ?>
                    <div class="point-total-row">
                      <span class="point-total-label"><i class="fa-solid fa-star me-1"></i>Điểm tích lũy</span>
                      <span class="point-total-value"><?php echo formatRice($order['order_point']); ?> PV</span>
                    </div>
                  <?php endif; ?>
                </div>
                <!-- <?php if (!isset($order_paid_by_wallet) || !$order_paid_by_wallet): ?>
                  <div class="payment-deadline-box" id="payment-deadline-box">
                    <i class="fa-regular fa-clock deadline-icon"></i>
                    <div class="deadline-content">
                      <div class="deadline-title">Vui lòng thanh toán trong <span id="deadline-countdown">30:00</span></div>
                      <div class="deadline-sub">Đơn hàng sẽ tự động hủy nếu không nhận được thanh toán.</div>
                    </div>
                  </div>
                <?php endif; ?> -->
                <div class="d-flex gap-3 mt-4 flex-wrap">
                  <a href="<?= site_url('don-mua') ?>" class="btn btn-brand flex-grow-1">
                    <i class="fa-solid fa-truck-fast me-2"></i>Theo dõi đơn hàng
                  </a>
                  <a href="<?php echo site_url(); ?>" class="btn btn-outline-brand flex-grow-1">
                    <i class="fa-solid fa-house me-2"></i>Quay về trang chủ
                  </a>
                </div>
                </div>
              </div>

            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
  <div id="payment-success-modal" class="payment-popup" style="display:none;">
    <div class="payment-popup-box" id="payment-success-modal-box">
      <button type="button" class="payment-popup-close" id="payment-popup-close-btn" aria-label="Đóng">
        <i class="fa-solid fa-xmark"></i>
      </button>
      <div class="success-icon" style="margin:0 auto 16px;"><i class="fa-solid fa-check"></i></div>
      <h3 class="thanks-title">Cảm ơn bạn đã đặt hàng!</h3>
      <p class="thanks-sub my-3">
        Thanh toán của bạn đã được ghi nhận thành công. Một email xác nhận đã được gửi tới
        <strong><?php echo isset($order['order_email']) ? $order['order_email'] : ''; ?></strong>.
      </p>
      <div class="d-flex flex-column flex-md-row justify-content-between gap-3 gap-md-1">
        <a href="<?php echo site_url('don-mua'); ?>" class="btn btn-brand">
          <i class="fa-solid fa-truck-fast"></i> Xem đơn hàng
        </a>
        <a href="<?php echo site_url('san-pham'); ?>" class="btn-outline-brand">
          <i class="fa-solid fa-cart-shopping"></i></i> Tiếp tục mua sắm
        </a>
      </div>

    </div>
  </div>
</article>
<script type="text/javascript">
  (function() {
    var modal = document.getElementById('payment-success-modal');
    var modalBox = document.getElementById('payment-success-modal-box');
    var closeBtn = document.getElementById('payment-popup-close-btn');

    if (!modal) return;

    function closePopup() {
      modal.style.display = 'none';
    }

    // Bấm ra ngoài vùng box (overlay) để đóng
    modal.addEventListener('click', function(e) {
      if (e.target === modal) {
        closePopup();
      }
    });

    // Bấm nút X để đóng
    if (closeBtn) {
      closeBtn.addEventListener('click', closePopup);
    }

    // Bấm ESC để đóng
    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape' && modal.style.display === 'flex') {
        closePopup();
      }
    });
  })();
</script>
<?php
$__is_sepay_order = !isset($order_paid_by_wallet) || !$order_paid_by_wallet;
$__is_paid_by_wallet = (isset($order_paid_by_wallet) && $order_paid_by_wallet);
?>
<?php if (!$__is_paid_by_wallet): ?>
  <script type="text/javascript">
    // === SEPAY MODE - Read config from database (default for all non-wallet orders) ===
    const SEPAY_CONFIG = {
      bank_code: '<?php echo get_config_value("sepay_bank_code", ""); ?>',
      account_no: '<?php echo get_config_value("sepay_account_number", ""); ?>',
      account_name: '<?php echo get_config_value("sepay_account_name", ""); ?>',
    };
    const ORDER_ID = <?php echo (int)$order['order_id']; ?>;
    const ORDER_CODE = '<?php echo $order['order_code']; ?>';

    const bankInfo = {
      id: SEPAY_CONFIG.bank_code,
      accountNo: SEPAY_CONFIG.account_no,
      accountName: SEPAY_CONFIG.account_name,
      template: 'compact',
    };

    const bankAddInfo = 'Dat coc don hang <?php echo $order['order_code']; ?> <?php echo $order['order_phone']; ?>';
    const bankAmount = parseInt('<?php echo $order['order_amount']; ?>');
    const qrCode = `https://img.vietqr.io/image/${bankInfo.id}-${bankInfo.accountNo}-${bankInfo.template}.png?amount=${bankAmount}&addInfo=${encodeURIComponent(bankAddInfo)}&accountName=${bankInfo.accountName}`;
    console.log('QR URL:', qrCode);
    const elQrcode = document.getElementById("img-qr-code");
    if (elQrcode) elQrcode.src = qrCode;

    // Auto-poll Sepay payment status
    const IS_PAID = <?php echo ((isset($order['transaction_status']) && (int)$order['transaction_status'] === 1) ? 'true' : 'false'); ?>;
    const IS_CANCELLED = <?php echo ((isset($order['transaction_status']) && (int)$order['transaction_status'] === -1) ? 'true' : 'false'); ?>;

    // if (IS_PAID) {

    //   window.location.replace('<?php echo site_url('don-mua'); ?>');
    // } else if (IS_CANCELLED) {

    //   window.location.replace('<?php echo site_url('don-mua'); ?>');
    // } else {

    //   window.__sepay_poll_disabled = false;
    //   const pollInterval = setInterval(function() {

    //     if (window.__sepay_poll_disabled) {
    //       clearInterval(pollInterval);
    //       return;
    //     }
    //     fetch('<?php echo site_url('checkout/check_payment_status/' . $order['order_id']); ?>')
    //       .then(r => r.json())
    //       .then(data => {
    //         if (data.success) {
    //           if (data.transaction_status === 1 || data.sepay_confirmed === 1) {

    //             clearInterval(pollInterval);
    //             window.location.replace('<?php echo site_url('don-mua'); ?>');
    //           } else if (data.transaction_status === -1) {

    //             clearInterval(pollInterval);
    //             window.location.reload();
    //           }
    //         }
    //       })
    //       .catch(err => console.log('Poll error:', err));
    //   }, 3000);
    // }

    function showPaymentSuccessPopup() {
      window.__sepay_poll_disabled = true;

      // Ẩn view QR, hiện view thanh toán thành công
      var qrView = document.getElementById('sepay-qr-view');
      var successView = document.getElementById('sepay-success-view');
      if (qrView) qrView.style.display = 'none';
      if (successView) {
        successView.style.display = 'block';
        // Cập nhật thời gian nhận xác nhận (client-side) vì server chưa trả field thời gian thanh toán
        var timeEl = document.getElementById('sepay-success-time');
        if (timeEl) {
          var now = new Date();
          var pad2 = function(n) {
            return String(n).padStart(2, '0');
          };
          timeEl.textContent = pad2(now.getDate()) + '/' + pad2(now.getMonth() + 1) + '/' + now.getFullYear() + ' ' + pad2(now.getHours()) + ':' + pad2(now.getMinutes());
        }
      }

      // Ẩn box đếm ngược ngay lập tức
      var deadlineBox = document.getElementById('payment-deadline-box');
      if (deadlineBox) deadlineBox.style.display = 'none';

      // Cập nhật phần "Vui lòng thanh toán..." bên panel trái sang trạng thái thành công
      var leftTitle = document.querySelector('.left-panel .thanks-title');
      var leftSub = document.querySelector('.left-panel .thanks-sub');
      var warningIconEl = document.querySelector('.left-panel .warning-icon');

      // Ẩn toàn bộ khối icon + tiêu đề + mô tả
      if (warningIconEl) warningIconEl.style.display = 'none';
      if (leftTitle) leftTitle.style.display = 'none';
      if (leftSub) leftSub.style.display = 'none';

      // Ẩn luôn div bọc ngoài chứa icon + tiêu đề (d-flex)
      var headerRow = document.querySelector('.left-panel .d-flex.align-items-center.gap-3');
      if (headerRow) headerRow.style.display = 'none';

      const modal = document.getElementById('payment-success-modal');
      if (modal) modal.style.display = 'flex';
    }
    if (IS_PAID) {
      // Đã thanh toán khi vừa load trang → hiện popup luôn, không redirect ngay
      showPaymentSuccessPopup();
    } else if (IS_CANCELLED) {
      // Đơn đã bị hủy → chuyển về giỏ hàng ngay
      window.location.replace('<?php echo site_url('gio-hang'); ?>');
    } else {
      window.__sepay_poll_disabled = false;
      const pollInterval = setInterval(function() {
        if (window.__sepay_poll_disabled) {
          clearInterval(pollInterval);
          return;
        }
        fetch('<?php echo site_url('checkout/check_payment_status/' . $order['order_id']); ?>')
          .then(r => r.json())
          .then(data => {
            if (data.success) {
              if (data.transaction_status === 1 || data.sepay_confirmed === 1) {
                clearInterval(pollInterval);
                showPaymentSuccessPopup(); // hiện popup thay vì redirect ngay
              } else if (data.transaction_status === -1) {
                // Đơn bị hủy (admin hủy hoặc auto-cancel) → chuyển về giỏ hàng ngay
                clearInterval(pollInterval);
                window.__sepay_poll_disabled = true;
                window.location.replace('<?php echo site_url('gio-hang'); ?>');
              }
            }
          })
          .catch(err => console.log('Poll error:', err));
      }, 3000);
    }
  </script>
<?php endif; ?>
<?php if (!$__is_paid_by_wallet): ?>
  <script type="text/javascript">
    (function() {
      // Server đã tính sẵn số giây còn lại — không dựa vào Date.now() của client nữa
      var remaining = parseInt('<?php echo $__remaining_seconds; ?>', 10);
      const ORDER_ID = <?php echo (int)$order['order_id']; ?>;
      const ORDER_CODE = '<?php echo $order['order_code']; ?>';

      var elCountdown = document.getElementById('deadline-countdown');
      var elBox = document.getElementById('payment-deadline-box');

      // Không có phần tử #payment-deadline-box (đơn đã thanh toán / không phải sepay) thì không chạy countdown
      if (!elCountdown || !elBox) return;

      function pad(n) {
        return String(n).padStart(2, '0');
      }

      var timer = null;
      var isExpired = false;

      // Gọi API hủy đơn khi hết hạn
      function cancelOrderAndShowModal() {
        // Keep polling while the server decides whether payment permits expiry.

        // Gọi API hủy đơn
        var xhr = new XMLHttpRequest();
        xhr.open('POST', '<?php echo site_url('sepay/auto_cancel/cancel_order'); ?>', true);
        xhr.setRequestHeader('Content-Type', 'application/x-www-form-urlencoded');
        xhr.timeout = 15000;
        xhr.onreadystatechange = function() {
          if (xhr.readyState === 4) {
            if (window.__sepay_poll_disabled) return;
            var result = null;
            try { result = JSON.parse(xhr.responseText); } catch (e) {}
            if (xhr.status === 200 && result && result.success === true && result.state === 'cancelled') {
              window.__sepay_poll_disabled = true;
              showExpiredModal();
            } else {
              showReconciliationPending();
            }
          }
        };
        xhr.onerror = showReconciliationPending;
        xhr.ontimeout = showReconciliationPending;
        xhr.send('order_id=' + ORDER_ID);
      }

      function showReconciliationPending() {
        if (window.__sepay_poll_disabled) return;
        var subEl = elBox.querySelector('.deadline-sub');
        if (subEl) subEl.textContent = 'Đang kiểm tra thanh toán. Nếu đã chuyển tiền, vui lòng không chuyển lại.';
      }

      function showExpiredModal() {
        if (isExpired) return; // Tránh gọi 2 lần
        isExpired = true;

        // Dừng mọi interval còn lại
        if (timer) clearInterval(timer);

        var expiredHtml = `
        <div id="expired-modal" style="position:fixed;inset:0;background:rgba(0,0,0,0.5);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;">
          <div style="background:#fff;border-radius:18px;padding:20px;max-width:420px;width:100%;text-align:center;">
            <div style="width:60px;height:60px;border-radius:50%;background:#e5484d;margin:0 auto 16px;display:flex;align-items:center;justify-content:center;">
              <i class="fa-solid fa-xmark" style="color:#fff;font-size:32px;"></i>
            </div>
            <h3 style="margin:0 0 8px;font-weight:800;color:#1b2436;">Đơn hàng đã bị hủy tự động</h3>
            <p style="margin:0 0 16px;color:#6b7280;">Đơn hàng <strong style="color:#1c4fce;">${ORDER_CODE}</strong> chưa nhận được thanh toán trong 30 phút nên đã bị hủy tự động.</p>
            <p style="margin:0 0 16px;color:#9ca3af;font-size:0.85rem;">Bạn có thể tạo đơn hàng mới hoặc liên hệ hỗ trợ để được hỗ trợ thanh toán.</p>
             <div class="d-flex flex-column flex-md-row justify-content-between gap-3 gap-md-1">
        <a href="<?php echo site_url('gio-hang'); ?>" class="btn btn-brand">
          <i class="fa-solid fa-cart-shopping"></i> Quay về giỏ hàng
        </a>
 <a href="<?php echo site_url(); ?>" class="btn btn-outline-brand flex-grow-1">
                    <i class="fa-solid fa-house me-2"></i>Quay về trang chủ
                  </a>
      </div>
          </div>
        </div>`;
        document.body.insertAdjacentHTML('beforeend', expiredHtml);
      }

      function updateCountdown() {
        // Nếu đã xác nhận thanh toán thành công (cờ được set bởi showPaymentSuccessPopup ở script SePay)
        // thì dừng đếm ngược ngay, không tiếp tục chạy tới 0 và không báo hủy đơn.
        if (window.__sepay_poll_disabled) {
          if (timer) clearInterval(timer);
          return;
        }

        if (remaining <= 0) {
          elCountdown.textContent = '00:00';
          var subEl = elBox.querySelector('.deadline-sub');
          if (subEl) subEl.textContent = 'Đơn hàng đã hết hạn thanh toán.';
          elCountdown.style.color = '#e5484d';
          elBox.classList.add('deadline-urgent');
          if (timer) clearInterval(timer);
          // Gọi API hủy đơn và hiển thị modal, chuyển về giỏ hàng
          cancelOrderAndShowModal();
          return;
        }

        var minutes = Math.floor(remaining / 60);
        var seconds = remaining % 60;

        elCountdown.textContent = pad(minutes) + ':' + pad(seconds);

        // Cảnh báo đỏ khi còn dưới 5 phút
        if (remaining <= 300) {
          elBox.classList.add('deadline-urgent');
          // Thêm thông báo nhắc nhở nếu chưa có
          if (!document.getElementById('urgent-warning')) {
            var warningHtml = '<div id="urgent-warning" style="background:#fee2e2;border:1px solid #fecaca;border-radius:8px;padding:10px 14px;margin-top:10px;color:#dc2626;font-size:0.85rem;font-weight:600;text-align:center;"><i class="fa-solid fa-circle-exclamation"></i> Còn 5 phút! Vui lòng chuyển khoản ngay để tránh đơn bị hủy.</div>';
            elBox.insertAdjacentHTML('beforeend', warningHtml);
          }
        } else {
          elBox.classList.remove('deadline-urgent');
          var warning = document.getElementById('urgent-warning');
          if (warning) warning.remove();
        }

        remaining--;
      }

      updateCountdown();
      timer = setInterval(updateCountdown, 1000);
    })();
  </script>
<?php endif; ?>
<?php if ($__is_paid_by_wallet): ?>
  <script type="text/javascript">
    (function() {
      var modal = document.getElementById('payment-success-modal');
      if (modal) {
        modal.style.display = 'flex';
      }
    })();
  </script>
<?php endif; ?>
