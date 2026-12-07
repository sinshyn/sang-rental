const { chromium } = require(`${process.env.USERPROFILE}/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright`);
const { spawn } = require('child_process');
const net = require('net');
const path = require('path');
const os = require('os');
const fs = require('fs');
const root = process.cwd();
const processes = [];
async function freePort() { return new Promise((resolve, reject) => { const s = net.createServer(); s.on('error', reject); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); }); }); }
async function ready(url, timeout = 30000) {
  const until = Date.now() + timeout;
  while (Date.now() < until) { try { const r = await fetch(url, { redirect: 'manual' }); if (r.status < 500) return; } catch {} await new Promise(r => setTimeout(r, 300)); }
  throw new Error(`Service did not start: ${new URL(url).pathname}`);
}
function start(command, args, cwd, env) {
  const child = spawn(command, args, { cwd, env: { ...process.env, ...env }, stdio: 'ignore', windowsHide: true });
  processes.push(child); return child;
}
(async () => {
  let browser;
  try {
    const adminPort = await freePort(), apiPort = await freePort(), webPort = await freePort();
    const mediaRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'sangrental-media-e2e-'));
    const shared = { ASPNETCORE_ENVIRONMENT: 'Development', DOTNET_ENVIRONMENT: 'Development', ConnectionStrings__SangRental: process.env.SANG_TEST_CONNECTION, Media__RootPath: mediaRoot };
    start('dotnet', ['bin/Release/net10.0/SangRental.Admin.dll', '--urls', `https://localhost:${adminPort}`], path.join(root, 'admin/SangRental.Admin'), shared);
    start('dotnet', ['bin/Release/net10.0/SangRental.Api.dll', '--urls', `https://localhost:${apiPort}`], path.join(root, 'backend/SangRental.Api'), shared);
    const webRoot = process.env.SANG_TEST_FRONTEND;
    start('node', ['node_modules/next/dist/bin/next', 'start', '-p', String(webPort)], webRoot, { API_BASE_URL: `https://localhost:${apiPort}`, NODE_TLS_REJECT_UNAUTHORIZED: '0' });
    process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
    await Promise.all([ready(`https://localhost:${adminPort}/health/live`), ready(`https://localhost:${apiPort}/health/live`), ready(`http://localhost:${webPort}/`)]);
    browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
    const context = await browser.newContext({ ignoreHTTPSErrors: true });
    const page = await context.newPage();
    await page.goto(`https://localhost:${adminPort}/account/login`);
    await page.locator('#username').fill(process.env.SANG_TEST_USER);
    await page.locator('#password').fill(process.env.SANG_TEST_PASSWORD);
    await Promise.all([page.waitForURL(url => !url.pathname.includes('/account/login')), page.locator('form button[type=submit]').click()]);
    const editUrl = `https://localhost:${adminPort}/catalog/publication?modelId=${process.env.SANG_TEST_MODEL}`;
    await page.goto(editUrl); await page.waitForSelector('.ck-editor__editable');
    const png = await page.evaluate(() => { const c = document.createElement('canvas'); c.width=32;c.height=32;const ctx=c.getContext('2d');ctx.fillStyle='red';ctx.fillRect(0,0,32,32);return c.toDataURL('image/png').split(',')[1]; });
    let chooser = page.waitForEvent('filechooser'); await page.getByRole('button', { name: 'Upload image from computer' }).click();
    await (await chooser).setFiles({ name: 'content.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
    await page.waitForFunction(() => document.querySelector('.ck-editor__editable img[src^="/media/content/"]'));
    const webm = await page.evaluate(async () => {
      const c=document.createElement('canvas'); c.width=64;c.height=64;const ctx=c.getContext('2d');const stream=c.captureStream(10);
      const recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8'});const chunks=[];recorder.ondataavailable=e=>chunks.push(e.data);
      const done=new Promise(resolve=>recorder.onstop=resolve);recorder.start();let frame=0;const timer=setInterval(()=>{ctx.fillStyle=frame++%2?'blue':'red';ctx.fillRect(0,0,64,64)},100);
      await new Promise(r=>setTimeout(r,1800)); clearInterval(timer);recorder.stop();await done;stream.getTracks().forEach(t=>t.stop());
      return Array.from(new Uint8Array(await new Blob(chunks,{type:'video/webm'}).arrayBuffer()));
    });
    chooser = page.waitForEvent('filechooser'); await page.getByRole('button', { name: /video.*máy/ }).click();
    await (await chooser).setFiles({ name: 'content.webm', mimeType: 'video/webm', buffer: Buffer.from(webm) });
    await page.waitForFunction(() => document.querySelector('.ck-editor__editable video[src^="/media/content/"]'));
    const videoPath = await page.locator('.ck-editor__editable video[src^="/media/content/"]').getAttribute('src');
    await page.getByRole('button', { name: 'Insert image via URL' }).click();
    const imageUrlInput = page.locator('input[placeholder="https://example.com/image.png"]');
    await imageUrlInput.fill('https://example.com/test-image.png'); await imageUrlInput.press('Enter');
    await page.waitForFunction(() => document.querySelector('.ck-editor__editable img[src="https://example.com/test-image.png"]'));
    await page.getByRole('button', { name: /URL video MP4/ }).click();
    await page.locator('input[type=url]').fill('https://example.com/test-video.mp4');
    await page.locator('input[type=url]').locator('..').locator('button').click();
    await page.waitForFunction(() => document.querySelector('.ck-editor__editable video[src="https://example.com/test-video.mp4"]'));
    await page.getByRole('button', { name: 'Insert media' }).click();
    const mediaUrlInput = page.locator('input.ck-input-text[inputmode=url]:visible');
    await mediaUrlInput.fill('https://www.youtube.com/watch?v=dQw4w9WgXcQ'); await mediaUrlInput.press('Enter');
    const anonymous = await browser.newContext({ ignoreHTTPSErrors: true });
    const draftResponse = await anonymous.request.get(`https://localhost:${adminPort}${videoPath}`);
    if (draftResponse.status() !== 404) throw new Error(`Draft video status: ${draftResponse.status()}`);
    await page.locator('#model-reason').fill('Synthetic media integration test');
    await page.locator('input[name="ModelInput.ConfirmApproval"]').check();
    await Promise.all([page.waitForURL(url => !url.searchParams.has('modelId')), page.locator('#publish-model button[type=submit]').click()]);
    await page.goto(editUrl); await page.waitForSelector('.ck-editor__editable video[src^="/media/content/"]');
    if (await page.locator('.ck-editor__editable img[src^="/media/content/"]').count() !== 1) throw new Error('Image not restored in editor: ' + await page.locator('#model-description').inputValue());
    if (await page.locator('.ck-editor__editable img[src="https://example.com/test-image.png"]').count() !== 1) throw new Error('Image URL not restored');
    if (await page.locator('.ck-editor__editable video[src="https://example.com/test-video.mp4"]').count() !== 1) throw new Error('Video URL not restored');
    if (!(await page.locator('#model-description').inputValue()).includes('youtube.com/watch')) throw new Error('YouTube URL not restored');
    const visitor = await anonymous.newPage();
    await visitor.goto(`http://localhost:${webPort}/xe/${process.env.SANG_TEST_CODE}`);
    const player = visitor.locator('.rich-description video[src^="/media/content/"]'); await player.waitFor();
    if (await visitor.locator('.rich-description iframe[src^="https://www.youtube-nocookie.com/embed/"]').count() !== 1) throw new Error('YouTube embed not displayed');
    const playback = await player.evaluate(async video => {
      if (video.readyState < 1) await new Promise((resolve, reject) => { video.addEventListener('loadedmetadata',resolve,{once:true});video.addEventListener('error',()=>reject(new Error('metadata error')),{once:true});setTimeout(()=>reject(new Error('metadata timeout')),10000); });
      video.muted=true; await video.play(); await new Promise(r=>setTimeout(r,300));
      video.currentTime=0.5; await new Promise((resolve,reject)=>{if (!video.seeking) return resolve();video.addEventListener('seeked',resolve,{once:true});setTimeout(()=>reject(new Error('seek timeout')),5000)});
      return { time: video.currentTime, duration: video.duration, error: video.error?.code || null };
    });
    if (playback.error || playback.time < 0.35) throw new Error('Video did not play and seek');
    console.log('PASS: browser file uploads, image/video URLs, YouTube, draft denial, publication, reload, website playback and seek.');
    await anonymous.close();
  } finally {
    if (browser) await browser.close();
    for (const child of processes) child.kill();
  }
})().catch(error => { console.error(error.message); process.exitCode=1; });
