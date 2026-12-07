import { NextResponse, type NextRequest } from "next/server";

// Template example routes are not SangRental features. Return 404 even when
// someone navigates to an example directly; shared components stay available.
export function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const examples = ["/app", "/components", "/errors", "/layouts", "/modules", "/pages", "/utilities", "/auth"];
  if (examples.some((prefix) => path === prefix || path.startsWith(`${prefix}/`)) || path.startsWith("/dashboard/")) {
    return new NextResponse(null, { status: 404 });
  }
  return NextResponse.next();
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
