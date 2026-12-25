import assert from "node:assert/strict";
import { catalogMediaUrl } from "../src/lib/catalog/media.ts";
import { GET } from "../src/app/media/catalog/[id]/[fileName]/route.ts";

const id = "01234567-89ab-cdef-0123-456789abcdef";
const fileName = "0123456789abcdef0123456789abcdef.webp";
const originalFetch = globalThis.fetch;
const previousBase = process.env.API_BASE_URL;
const context = (imageId, name) => ({ params: Promise.resolve({ id: imageId, fileName: name }) });
try {
  assert.equal(catalogMediaUrl(id, fileName), `/media/catalog/${id}/${fileName}`);
  assert.equal(catalogMediaUrl(id, "../private"), null);
  process.env.API_BASE_URL = "https://api.example";
  globalThis.fetch = async (url, init) => {
    assert.equal(url, `https://api.example/media/catalog/${id}/${fileName}`);
    assert.equal(init.redirect, "error");
    return new Response("image", { status: 200, headers: { "Content-Type": "image/webp" } });
  };
  const response = await GET(new Request("https://shop.example"), context(id, fileName));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "image/webp");
  assert.equal(await response.text(), "image");
  assert.equal((await GET(new Request("https://shop.example"), context(id, "../private"))).status, 404);
  globalThis.fetch = async () => new Response(null, { status: 404 });
  assert.equal((await GET(new Request("https://shop.example"), context(id, fileName))).status, 404);
  console.log("PASS catalog media URL and proxy");
} finally {
  globalThis.fetch = originalFetch;
  if (previousBase === undefined) delete process.env.API_BASE_URL;
  else process.env.API_BASE_URL = previousBase;
}
