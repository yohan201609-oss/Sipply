import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { AUTH_TOKEN_KEY, ONBOARDING_COMPLETED_KEY } from "@/lib/auth-api";

function isAuthenticated(request: NextRequest): boolean {
  const token = request.cookies.get(AUTH_TOKEN_KEY)?.value;
  return !!token && token.length >= 20;
}

function isOnboardingCompleted(request: NextRequest): boolean {
  return request.cookies.get(ONBOARDING_COMPLETED_KEY)?.value === "true";
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const authed = isAuthenticated(request);
  const onboarded = isOnboardingCompleted(request);

  if (pathname === "/onboarding" || pathname.startsWith("/onboarding/")) {
    if (!authed) {
      const login = new URL("/login", request.url);
      login.searchParams.set("from", pathname);
      return NextResponse.redirect(login);
    }
    if (onboarded) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
    return NextResponse.next();
  }

  if (pathname === "/dashboard" || pathname.startsWith("/dashboard/")) {
    if (!authed) {
      const login = new URL("/login", request.url);
      login.searchParams.set("from", pathname);
      return NextResponse.redirect(login);
    }
    if (!onboarded) {
      return NextResponse.redirect(new URL("/onboarding", request.url));
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard", "/dashboard/:path*", "/onboarding"],
};
