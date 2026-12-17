import { NextResponse, type NextRequest } from "next/server";

import { safeDashboardNext } from "@/lib/utils";

export default function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (pathname === "/dashboard" || pathname.startsWith("/dashboard/")) {
    const url = request.nextUrl.clone();
    url.pathname = pathname === "/dashboard" ? "/home" : pathname.slice("/dashboard".length);
    return NextResponse.redirect(url, 301);
  }

  if (pathname === "/") return NextResponse.next();

  if (pathname === "/login") {
    if (request.nextUrl.searchParams.has("expired")) {
      const response = NextResponse.next();
      response.cookies.delete("mp_access");
      return response;
    }
    if (request.cookies.has("mp_access")) {
      const target = safeDashboardNext(request.nextUrl.searchParams.get("next"));
      return NextResponse.redirect(new URL(target, request.url));
    }
    return NextResponse.next();
  }

  if (!request.cookies.has("mp_access")) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|internal|_next|_vercel|.*\\..*).*)"],
};
