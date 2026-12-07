// Browser test against a mock catalog/quote API. It never connects to SQL or real customer data.
const { createServer } = require('node:http');
const { spawn } = require('node:child_process');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require(path.join(process.env.USERPROFILE, '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));

async function listen(server) { await new Promise(resolve => server.listen(0, '127.0.0.1', resolve)); return server.address().port; }
async function waitForServer(url, child) {
  for (let attempt = 0; attempt < 80; attempt++) {
    if (child.exitCode !== null) throw new Error(`Next exited ${child.exitCode}`);
    try { const response = await fetch(url); if (response.ok) return; } catch { /* startup */ }
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  throw new Error('Next server did not start');
}

async function main() {
  const qaDir = process.env.SANGRENTAL_QA_DIR;
  if (!qaDir) throw new Error('SANGRENTAL_QA_DIR is required');
  const mock = createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    res.setHeader('Content-Type', 'application/json');
    if (url.pathname === '/api/catalog/models/test') {
      res.end(JSON.stringify({ code: 'test', displayName: 'Xe thử', dailyRate: '150000.00' })); return;
    }
    if (url.pathname === '/api/catalog/models/test/quote') {
      const elapsed = (Date.parse(url.searchParams.get('end')) - Date.parse(url.searchParams.get('start'))) / 3600000;
      const days = elapsed >= 360 ? 15 : elapsed === 148 ? 6.9 : elapsed < 168 ? 6.5 : 7;
      const selected = url.searchParams.getAll('voucher');
      const options = [
        { code: '7NGAY', groupName: 'Thời gian', percent: 10, minimumDays: 7, eligible: days >= 7, unavailableReason: days >= 7 ? null : 'minimum_days' },
        { code: '15NGAY', groupName: 'Thời gian', percent: 20, minimumDays: 15, eligible: days >= 15, unavailableReason: days >= 15 ? null : 'minimum_days' },
        { code: 'KHACHCU', groupName: 'Khách cũ', percent: 10, minimumDays: 0, eligible: false, unavailableReason: 'customer_unverified' },
        { code: 'PAYONLINE', groupName: 'Online', percent: 5, minimumDays: 0, eligible: url.searchParams.get('paymentMethod') === 'Online', unavailableReason: url.searchParams.get('paymentMethod') === 'Online' ? null : 'online_required' },
      ];
      options.forEach(x => { x.remainingChargeableDays = Math.max(0, x.minimumDays - days).toFixed(4).replace(/\.?0+$/, ''); });
      const discountPercent = options.filter(x => selected.includes(x.code)).reduce((sum, x) => sum + x.percent, 0);
      const rental = 150000 * days, discount = rental * discountPercent / 100;
      res.end(JSON.stringify({ dailyRate: '150000.00', chargeableDays: days, rentalAmount: rental.toFixed(2), discountAmount: discount.toFixed(2), totalAmount: (rental - discount).toFixed(2), vouchers: options, selectedCodes: selected })); return;
    }
    res.statusCode = 404; res.end('{}');
  });
  const mockPort = await listen(mock);
  const portProbe = createServer(); const webPort = await listen(portProbe);
  await new Promise(resolve => portProbe.close(resolve));
  const next = spawn(process.execPath, [path.join(qaDir, 'node_modules/next/dist/bin/next'), 'start', '-p', String(webPort), '-H', '127.0.0.1'], {
    cwd: qaDir, env: { ...process.env, API_BASE_URL: `http://127.0.0.1:${mockPort}` }, stdio: 'ignore', windowsHide: true,
  });
  let browser;
  try {
    const base = `http://127.0.0.1:${webPort}`;
    await waitForServer(`${base}/bao-gia/test`, next);
    browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
    const excessParams = new URLSearchParams({ start: '2026-12-01T08:00:00+07:00', end: '2026-12-08T08:00:00+07:00' });
    for (let i = 0; i < 51; i++) excessParams.append('voucher', `CODE${i}`);
    const excess = await fetch(`${base}/api/catalog/test/quote?${excessParams}`);
    assert.equal(excess.status, 400, 'excess vouchers must be rejected, not silently truncated');
    assert.equal(excess.headers.get('cache-control'), 'no-store');
    const duplicate = await fetch(`${base}/api/catalog/test/quote?start=one&start=two`);
    assert.equal(duplicate.status, 400, 'ambiguous query must be rejected');
    for (const width of [1280, 390]) {
      const page = await browser.newPage({ viewport: { width, height: 800 } });
      await page.goto(`${base}/bao-gia/test`);
      assert.match(await page.locator('main').innerText(), /150\.000 VND \/ ngày/);
      await page.getByLabel('Nhận xe').fill('2026-12-01T08:00');
      await page.getByLabel('Trả xe').fill('2026-12-07T11:00');
      await page.getByRole('button', { name: 'Xem báo giá' }).click();
      await page.getByRole('button', { name: /7NGAY/ }).click();
      assert.match(await page.getByRole('status').innerText(), /chỉ áp dụng từ 7 ngày.*thuê thêm 0\.5 ngày/);
      await page.getByLabel('Trả xe').fill('2026-12-07T12:00');
      await page.getByRole('button', { name: 'Xem báo giá' }).click();
      await page.getByRole('button', { name: /7NGAY/ }).click();
      assert.match(await page.getByRole('status').innerText(), /thuê thêm 0\.1 ngày/);
      await page.getByLabel('Trả xe').fill('2026-12-08T08:00');
      await page.getByLabel('Phương thức thanh toán dự kiến').selectOption('Online');
      await page.getByRole('button', { name: 'Xem báo giá' }).click();
      await page.getByRole('button', { name: /7NGAY/ }).click();
      await page.getByRole('button', { name: /PAYONLINE/ }).click();
      await page.getByText('Tạm tính: 892.500 VND').waitFor();
      assert.equal(await page.getByRole('button', { name: /7NGAY/ }).getAttribute('aria-pressed'), 'true');
      assert.equal(await page.getByRole('button', { name: /PAYONLINE/ }).getAttribute('aria-pressed'), 'true');
      await page.getByRole('button', { name: /KHACHCU/ }).click();
      assert.match(await page.getByRole('status').innerText(), /xác minh từng thanh toán/);
      await page.getByLabel('Trả xe').fill('2026-12-16T08:00');
      await page.getByRole('button', { name: 'Xem báo giá' }).click();
      await page.getByRole('button', { name: /7NGAY/ }).click();
      await page.getByRole('button', { name: /15NGAY/ }).click();
      await page.getByText('Tạm tính: 1.800.000 VND').waitFor();
      assert.equal(await page.getByRole('button', { name: /7NGAY/ }).getAttribute('aria-pressed'), 'false');
      assert.equal(await page.getByRole('button', { name: /15NGAY/ }).getAttribute('aria-pressed'), 'true');
      await page.close();
    }
    console.log('PASS: quote UI in desktop and mobile Chromium against mock API; no SQL.');
  } finally {
    if (browser) await browser.close();
    next.kill();
    await new Promise(resolve => mock.close(resolve));
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
