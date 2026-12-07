const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(path.join(process.env.USERPROFILE, '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
(async () => {
 const root = path.resolve('admin/SangRental.Admin/wwwroot');
 const html = `<!doctype html><html lang="vi"><head><link rel="stylesheet" href="/rich-text.css"></head><body><form><textarea data-rich-text="true" data-media-kind="model" data-media-owner="1" maxlength="9992">&lt;figure class="image"&gt;&lt;img src="https://example.com/image.png"&gt;&lt;/figure&gt;</textarea></form><script type="module" src="/rich-text.js"></script></body></html>`;
 const server = http.createServer((req, res) => { if (req.url === '/') { res.setHeader('content-type','text/html'); return res.end(html); } const files = { '/rich-text.js': 'rich-text.js', '/rich-text.css': 'rich-text.css' }; if (!files[req.url]) { res.statusCode = 404; return res.end(); } res.setHeader('content-type', req.url.endsWith('.js') ? 'text/javascript' : 'text/css'); fs.createReadStream(path.join(root, files[req.url])).pipe(res); });
 await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
 let browser;
 try { browser = await chromium.launch({headless:true, executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'}); const page = await browser.newPage(); await page.goto(`http://127.0.0.1:${server.address().port}/`); await page.waitForSelector('.ck-editor__editable figure.image'); await page.locator('.ck-editor__editable figure.image').click(); await page.waitForSelector('.ck-balloon-panel_visible'); const buttons = await page.locator('.ck-balloon-panel_visible button').evaluateAll(nodes=>nodes.map(x=>x.getAttribute('aria-label') || x.getAttribute('title') || x.textContent.trim())); console.log('Image toolbar buttons:', buttons.join(' | ')); if (!buttons.some(x=>/resize/i.test(x || '')) || !buttons.some(x=>/left/i.test(x || '')) || !buttons.some(x=>/right/i.test(x || '')) || !buttons.some(x=>/center/i.test(x || ''))) throw Error('Missing image controls'); await page.getByRole('button',{name:'Left aligned image'}).click();
 await page.getByRole('button',{name:'Resize image'}).click();
 const options = await page.getByRole('button').allTextContents(); console.log('Resize choices:', options.filter(x => /25|50|75/.test(x)).join(' | '));
 await page.getByText('50%', { exact: true }).click();
 const value = await page.locator('textarea[data-rich-text]').inputValue();
 if (!value.includes('image-style-align-left') || !value.includes('width:50%')) throw Error('Image layout not saved to form field: ' + value);
 console.log('PASS: image alignment and resize persist in submitted editor HTML.');
 const css = fs.readFileSync('frontend/src/app/rich-image.css', 'utf8');
 await page.setViewportSize({width: 1100, height: 800});
 await page.setContent(`<style>${css}</style><div class="rich-description" style="width:400px"><figure class="image image_resized image-style-align-left" style="width:50%"><img src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=="></figure></div>`);
 const layout = await page.locator('figure.image').evaluate(e => ({width:e.getBoundingClientRect().width, float:getComputedStyle(e).float}));
 if (layout.float !== 'left' || Math.abs(layout.width - 200) > 1) throw Error('Website image layout did not match 50% and left alignment');
 await page.locator('figure.image').evaluate(e => {e.className='image image_resized image-style-align-right'});
 if (await page.locator('figure.image').evaluate(e => getComputedStyle(e).float) !== 'right') throw Error('Website image right alignment failed');
 await page.locator('figure.image').evaluate(e => {e.className='image image_resized image-style-align-center'});
 if (await page.locator('figure.image').evaluate(e => getComputedStyle(e).marginLeft) !== '100px') throw Error('Website image centering failed');
 await page.setViewportSize({width: 400, height: 800}); await page.locator('figure.image').evaluate(e => {e.className='image image_resized image-style-align-left'});
 if (await page.locator('figure.image').evaluate(e => getComputedStyle(e).float) !== 'none') throw Error('Website mobile image layout failed');
 console.log('PASS: website image layout, width and mobile behavior in Chromium.'); }
 finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
})().catch(err=>{console.error(err.message);process.exitCode=1;});
