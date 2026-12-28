type MapLocation = { link: string; query: string | null };

function allowedGoogleMapsUrl(value: string): URL | null {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
    if (url.hostname === "maps.app.goo.gl" && /^\/[A-Za-z0-9_-]{4,100}\/?$/.test(url.pathname)) return url;
    if (["www.google.com", "maps.google.com", "google.com"].includes(url.hostname) && url.pathname.startsWith("/maps")) return url;
  } catch { /* A plain address is not a URL. */ }
  return null;
}

function locationQuery(url: URL): string | null {
  const place = url.pathname.match(/^\/maps\/place\/([^/]+)/);
  if (place) { try { return decodeURIComponent(place[1]).replaceAll("+", " ").slice(0, 500); } catch { return null; } }
  const query = url.searchParams.get("query") || url.searchParams.get("q");
  if (query && query.length <= 500) return query;
  const match = url.href.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/) ?? url.href.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  if (match) {
    const lat = Number(match[1]); const lng = Number(match[2]);
    if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) return `${lat},${lng}`;
  }
  return null;
}

export async function resolveGoogleMap(value: string): Promise<MapLocation | null> {
  const input = value.trim();
  if (!input) return null;
  const link = allowedGoogleMapsUrl(input);
  if (!link) {
    if (/^[a-z][a-z0-9+.-]*:\/\//i.test(input)) return null;
    return { link: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(input)}`, query: input };
  }
  if (link.hostname !== "maps.app.goo.gl") {
    const query = locationQuery(link);
    return { link: link.href, query };
  }
  try {
    const response = await fetch(link, { method: "HEAD", redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(4000) });
    const destination = response.status >= 300 && response.status < 400 ? response.headers.get("location") : null;
    const resolved = destination ? allowedGoogleMapsUrl(destination) : null;
    if (!resolved || resolved.hostname === "maps.app.goo.gl") return { link: link.href, query: null };
    const query = locationQuery(resolved);
    return { link: link.href, query };
  } catch { return { link: link.href, query: null }; }
}

export async function resolveGoogleMapWithFallback(value: string, fallback: string): Promise<MapLocation | null> {
  const primary = await resolveGoogleMap(value);
  if (primary?.query || !fallback.trim() || fallback.trim() === value.trim()) return primary;
  const secondary = await resolveGoogleMap(fallback);
  return secondary?.query ? { link: primary?.link ?? secondary.link, query: secondary.query } : primary;
}
