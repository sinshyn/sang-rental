export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    const url = new URL(request.url);
    const host = request.headers.get("host");
    const forwardedProtocol = request.headers.get("x-forwarded-proto");
    if (host && (forwardedProtocol === "http" || forwardedProtocol === "https")) {
      return origin === new URL(`${forwardedProtocol}://${host}`).origin;
    }
    return origin === url.origin;
  } catch {
    return false;
  }
}
