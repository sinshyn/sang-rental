const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium } = require(path.join(process.env.USERPROFILE, ".cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright"));

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe" });
  try {
    const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1280, height: 800 } });
    let registered = false, confirmed = false, loggedIn = false, booking = null;
    const throughProxy = process.argv.includes("--through-proxy");
    if (!throughProxy) {
    await context.route("**/api/customer/**", async route => {
      const url = new URL(route.request().url());
      const pathname = url.pathname;
      if (pathname.endsWith("/csrf")) return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ requestToken: "synthetic-csrf" }) });
      if (pathname.endsWith("/register")) { registered = true; return route.fulfill({ status: 202 }); }
      if (pathname.endsWith("/confirm")) { confirmed = registered; return route.fulfill({ status: confirmed ? 204 : 400 }); }
      if (pathname.endsWith("/login")) { loggedIn = confirmed; return route.fulfill({ status: loggedIn ? 204 : 401 }); }
      if (pathname.endsWith("/logout")) { loggedIn = false; return route.fulfill({ status: 204 }); }
      if (pathname.endsWith("/session")) return route.fulfill(loggedIn ? { status: 200, contentType: "application/json", body: JSON.stringify({ username: "test-customer" }) } : { status: 401 });
      if (pathname.endsWith("/bookings")) return route.fulfill(loggedIn ? { status: 200, contentType: "application/json", body: JSON.stringify({ items: booking ? [booking] : [], hasNext: false }) } : { status: 401 });
      return route.fulfill({ status: 404 });
    });
    await context.route("**/api/booking-submit", async route => {
      assert.equal(loggedIn, true);
      assert.equal(route.request().headers()["x-csrf-token"], "synthetic-csrf");
      const data = route.request().postDataJSON();
      booking = { id: data.requestId, modelName: "Xe giả lập", pickupUtc: data.pickup, returnUtc: data.return, status: "Held", totalAmount: 300000 };
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ status: "Held", expiresAtUtc: "2030-01-01T01:00:00Z", rentalAmount: 300000, discountAmount: 0, deliveryFee: 0, totalAmount: 300000, dueNow: 100000, dueAtPickup: 200000, paymentReference: "TEST", qrUrl: null }) });
    });
    }
    const page = await context.newPage();
    await page.goto("https://localhost:7448/tai-khoan");
    await page.getByRole("button", { name: "Tạo tài khoản" }).first().click();
    await page.locator('input[name="username"]').fill("test-customer");
    await page.locator('input[name="email"]').fill("test@example.invalid");
    await page.locator('input[name="password"]').fill("TestPassword!123");
    await page.locator('form button[type="submit"], form button:not([type])').click();
    await page.getByText("Nếu thông tin hợp lệ", { exact: false }).waitFor();
    await page.goto("https://localhost:7448/tai-khoan/xac-nhan#userId=00000000-0000-0000-0000-000000000001&token=fake-token");
    await page.getByRole("button", { name: "Xác nhận địa chỉ email" }).click();
    await page.getByText("Email đã được xác nhận", { exact: false }).waitFor();
    assert.equal(new URL(page.url()).search, "");
    await page.goto("https://localhost:7448/tai-khoan");
    await page.locator('input[name="username"]').fill("test-customer");
    await page.locator('input[name="password"]').fill("TestPassword!123");
    await page.locator('form button[type="submit"], form button:not([type])').click();
    await page.getByRole("button", { name: "Đăng xuất" }).waitFor();
    await page.goto("https://localhost:7448/thu-nghiem-dat-xe");
    await page.locator('input[name="customerName"]').fill("Khách thử");
    await page.locator('input[name="phone"]').fill("0900000000");
    await page.locator('input[name="email"]').fill("test@example.invalid");
    await page.locator('input[name="pickup"]').fill("2030-01-10T09:00");
    await page.locator('input[name="return"]').fill("2030-01-11T09:00");
    await page.locator('input[name="pickupLocation"]').fill("Điểm thử");
    await page.locator('input[name="returnLocation"]').fill("Điểm thử");
    await page.getByRole("button", { name: "Tiếp tục đặt xe" }).click();
    await page.getByText("Đơn đang chờ thanh toán", { exact: false }).waitFor();
    await page.goto("https://localhost:7448/tai-khoan/don-dat-xe");
    await page.getByText("Xe giả lập").waitFor();
    await page.setViewportSize({ width: 375, height: 812 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
    await page.goto("https://localhost:7448/tai-khoan");
    await page.getByRole("button", { name: "Đăng xuất" }).click();
    await page.getByText("Đã đăng xuất.").waitFor();
    if (!throughProxy) assert.equal(loggedIn, false);
    else {
      const cookies = await context.cookies();
      assert.equal(cookies.some(cookie => cookie.name === "__Host-SangRental.Customer"), false);
    }
    console.log(`PASS browser HTTPS UI ${throughProxy ? "through proxy and simulated API" : "with mocked requests"}; no database or provider used.`);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
