import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { setTimeout as delay } from "node:timers/promises";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const admin = resolve(root, "admin/sangrental-admin");

async function availablePort() {
  const server = createServer();
  await new Promise((accept, reject) => server.once("error", reject).listen(0, "127.0.0.1", accept));
  const { port } = server.address();
  await new Promise((accept, reject) => server.close(error => error ? reject(error) : accept()));
  return port;
}

test("Next admin protects anonymous pages and blocks legacy demo routes", { timeout: 60000 }, async () => {
  const port = await availablePort();
  const origin = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, [resolve(admin, "node_modules/next/dist/bin/next"), "start", "--hostname", "127.0.0.1", "--port", String(port)], {
    cwd: admin, env: { ...process.env, SANGRENTAL_API_ORIGIN: "" }, windowsHide: true, stdio: ["ignore", "pipe", "pipe"],
  });
  let output = "";
  child.stdout.on("data", chunk => { output = (output + chunk).slice(-4000); });
  child.stderr.on("data", chunk => { output = (output + chunk).slice(-4000); });
  try {
    let ready = false;
    for (let i = 0; i < 80; i++) {
      if (child.exitCode !== null) throw new Error(`Admin exited during startup: ${output}`);
      try { const response = await fetch(`${origin}/account/login`, { signal: AbortSignal.timeout(1000) }); if (response.ok) { ready = true; break; } } catch { /* Next is starting. */ }
      await delay(250);
    }
    assert.ok(ready, `Admin did not start: ${output}`);
    for (const path of ["/dashboard", "/fleet", "/orders", "/catalog/models"]) {
      const response = await fetch(`${origin}${path}`, { redirect: "manual", signal: AbortSignal.timeout(5000) });
      assert.equal(response.status, 307, path);
      assert.match(response.headers.get("location") ?? "", /\/account\/login/, path);
    }
    for (const path of ["/app/calendar", "/components/buttons", "/dashboard/analytics"]) {
      const response = await fetch(`${origin}${path}`, { redirect: "manual", signal: AbortSignal.timeout(5000) });
      assert.equal(response.status, 404, path);
    }
  } finally {
    child.kill();
    await Promise.race([new Promise(resolveExit => child.once("exit", resolveExit)), delay(3000)]);
  }
});
