export function isBookingDocumentOriginAllowed(request: Request): boolean {
  try {
    const origin = new URL(request.headers.get("origin") ?? "");
    const host = request.headers.get("host");
    const forwardedProtocol = request.headers.get("x-forwarded-proto");
    const current = new URL(request.url);
    const protocol = forwardedProtocol === "https" || forwardedProtocol === "http" ? forwardedProtocol : current.protocol.slice(0, -1);
    if (!host || origin.origin !== `${protocol}://${host}`) return false;
    return protocol === "https" || (protocol === "http" && (origin.hostname === "localhost" || origin.hostname === "127.0.0.1"));
  } catch {
    return false;
  }
}
