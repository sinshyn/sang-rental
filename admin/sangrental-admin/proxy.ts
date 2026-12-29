import { NextRequest, NextResponse } from "next/server";
import { pagePermissions } from "./config/page-permissions";

// Admin sessions are verified by the API on every navigation. Unknown pages are
// denied for staff until their page and API permissions are explicitly mapped.
export async function proxy(request: NextRequest) {
  const cookie = request.cookies.get("__Host-SangRental.Admin");
  if (!cookie) return NextResponse.redirect(new URL("/account/login", request.url));
  const origin = process.env.SANGRENTAL_API_ORIGIN;
  if (!origin) return new NextResponse("Session verification unavailable", { status: 503 });
  let url: URL;
  try { url = new URL(origin); } catch { return new NextResponse("Session verification unavailable", { status: 503 }); }
  if (url.protocol !== "https:" || url.pathname !== "/" || url.search || url.hash || url.username || url.password)
    return new NextResponse("Session verification unavailable", { status: 503 });
  let response: Response;
  try {
    response = await fetch(new URL("/auth/session", url), {
      headers: { cookie: `__Host-SangRental.Admin=${cookie.value}` }, cache: "no-store", redirect: "error",
    });
  } catch { return new NextResponse("Session verification unavailable", { status: 503 }); }
  if (response.status === 401) return NextResponse.redirect(new URL("/account/login", request.url));
  if (!response.ok) return new NextResponse("Session verification unavailable", { status: 503 });
  const session: { roles?: unknown; permissions?: unknown } = await response.json();
  if (!Array.isArray(session.roles) || !Array.isArray(session.permissions)) return new NextResponse(null, { status: 403 });
  if (session.roles.includes("Admin")) return NextResponse.next();
  if (!session.roles.some(role => role === "Staff" || role === "Manager")) return new NextResponse(null, { status: 403 });
  const permissions = session.permissions;
  if (request.nextUrl.pathname === "/offer-images" && permissions.includes("page.system-settings")) return NextResponse.next();
  const allowedPages = pagePermissions.filter(page => permissions.includes(page.value));
  if (request.nextUrl.pathname === "/dashboard" && allowedPages.length > 0)
    return NextResponse.redirect(new URL(allowedPages[0].href, request.url));
  if (allowedPages.some(page => request.nextUrl.pathname === page.href || request.nextUrl.pathname.startsWith(page.href + "/"))) return NextResponse.next();
  return NextResponse.redirect(new URL("/account/access-denied", request.url));
}

export const config = { matcher: ["/((?!api/|auth/|account/|_next/|brand/|images/|favicon.ico|sangrental-icon.svg|llms.txt).*)"] };
