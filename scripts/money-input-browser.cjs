const { chromium } = require(require('node:path').join(process.env.USERPROFILE, '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const fs = require('node:fs');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  try {
    const page = await browser.newPage();
    await page.setContent('<form><label for="rate">Giá</label><input id="rate" name="Draft.DailyRate" type="number" min="0.01" step="0.01" required data-money-input="true"><button>Submit</button></form>');
    await page.addScriptTag({ content: fs.readFileSync('admin/SangRental.Admin/wwwroot/money-input.js', 'utf8') });
    const input = page.locator('#rate');
    await input.pressSequentially('1500000');
    assert.equal(await input.inputValue(), '1.500.000');
    assert.equal(await page.locator('[name="Draft.DailyRate"]').inputValue(), '1500000');
    await input.evaluate(element => element.setSelectionRange(2, 2));
    await input.press('Backspace');
    assert.equal(await input.inputValue(), '500.000');
    await input.fill('150.000,25');
    assert.equal(await page.locator('[name="Draft.DailyRate"]').inputValue(), '150000.25');
    await input.fill('0');
    assert.equal(await page.locator('form').evaluate(form => form.checkValidity()), false);
    await page.evaluate(() => {
      const form = document.createElement('form');
      form.innerHTML = '<input type="number" name="second" value="120000" data-money-input="true">';
      document.body.append(form);
    });
    await page.waitForSelector('input[data-money-enhanced="true"][name="second"]', { state: 'attached' });
    assert.equal(await page.locator('form').last().locator('input[type="text"]').inputValue(), '120.000');
    console.log('PASS: money input browser formatting, form value, validation and dynamic navigation');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
