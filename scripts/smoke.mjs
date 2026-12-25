import { spawn, execFileSync } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const children = [];
const results = [];
// Isolate smoke keys from real development sessions and the user's profile key ring.
const keyDirectory = resolve(root, "artifacts", `smoke-keys-${process.pid}-${Date.now()}`);
mkdirSync(keyDirectory, { recursive: true });
const smokeEnvironment = { ConnectionStrings__SangRental: "", DataProtection__KeyDirectory: keyDirectory };
function start(command, args, env = {}) {
  const child = spawn(command, args, { cwd: root, env: { ...process.env, ...env }, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
  child.log = "";
  child.stdout.on("data", data => { child.log = (child.log + data).slice(-6000); });
  child.stderr.on("data", data => { child.log = (child.log + data).slice(-6000); });
  child.on("error", error => { child.failure = error; });
  children.push(child);
  return child;
}
async function request(url) { return fetch(url, { redirect: "manual", signal: AbortSignal.timeout(5000) }); }
async function ready(child, url) {
  for (let i = 0; i < 60; i++) {
    if (child.failure) throw child.failure;
    if (child.exitCode !== null) throw new Error(`Process exited: ${child.log}`);
    try { if ((await request(url)).ok) return; } catch { /* Startup may still be in progress. */ }
    await delay(500);
  }
  throw new Error(`Startup timeout: ${url}\n${child.log}`);
}
async function check(name, url, status, validate = () => true) {
  const response = await request(url);
  const body = await response.text();
  if (response.status !== status || !validate(body, response)) {
    const diagnostic = response.status === 500 ? body.match(/\b(?:[A-Za-z]+\.)*[A-Za-z]+Exception\b/)?.[0] : null;
    throw new Error(`${name}: expected ${status}, got ${response.status}${diagnostic ? ` (${diagnostic})` : ""}`);
  }
  results.push({ name, status, result: "PASS" });
  console.log(`PASS ${name} (${status})`);
}
try {
  // No SQL connection is allowed during scaffold smoke tests.
  const api = start("dotnet", ["backend/SangRental.Api/bin/Debug/net10.0/SangRental.Api.dll", "--contentRoot", resolve(root, "backend/SangRental.Api"), "--urls", "http://127.0.0.1:15100", "--environment", "Development"], smokeEnvironment);
  const web = start(process.execPath, ["frontend/node_modules/next/dist/bin/next", "start", "frontend", "--hostname", "127.0.0.1", "--port", "13000"]);
  await Promise.all([ready(api, "http://127.0.0.1:15100/health/live"), ready(web, "http://127.0.0.1:13000")]);
  await check("api-live", "http://127.0.0.1:15100/health/live", 200);
  await check("api-ready-without-db", "http://127.0.0.1:15100/health/ready", 503, body => body === "Unhealthy");
  await check("api-openapi", "http://127.0.0.1:15100/openapi/v1.json", 200, body => Boolean(JSON.parse(body).openapi));
  await check("api-problem-details", "http://127.0.0.1:15100/missing", 404, (body, response) => response.headers.get("content-type")?.includes("application/problem+json") && JSON.parse(body).status === 404);
  await check("api-catalog-images-protected", "http://127.0.0.1:15100/api/admin/catalog/models/1/images", 401);
  await check("frontend-production", "http://127.0.0.1:13000/", 200, body => body.includes('lang="vi"') && body.includes("Chưa tiếp nhận đặt xe") && !body.includes("Kh?m ph?"));
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  for (const child of children.reverse()) {
    if (!child.pid || child.exitCode !== null) continue;
    if (process.platform === "win32") {
      try { execFileSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], { windowsHide: true, stdio: "ignore", timeout: 5000 }); } catch { child.kill(); }
    } else child.kill("SIGTERM");
  }
  mkdirSync(resolve(root, "artifacts"), { recursive: true });
  writeFileSync(resolve(root, "artifacts/smoke-results.json"), JSON.stringify({ passed: !process.exitCode, results }, null, 2));
}
