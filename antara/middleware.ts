import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    const isAuth = !!token;
    const isAuthPage = req.nextUrl.pathname.startsWith("/login") || req.nextUrl.pathname.startsWith("/signup");
    const isOnboardingPage = req.nextUrl.pathname.startsWith("/onboarding");

    if (isAuthPage) {
       if (isAuth) return NextResponse.redirect(new URL("/dashboard", req.url));
       return null;
    }

    if (!isAuth) {
      let from = req.nextUrl.pathname;
      if (req.nextUrl.search) from += req.nextUrl.search;
      return NextResponse.redirect(new URL(`/login?from=${encodeURIComponent(from)}`, req.url));
    }

    // Onboarding Enforcer
    if (token && !token.onboardingCompleted && !isOnboardingPage) {
      return NextResponse.redirect(new URL("/onboarding", req.url));
    }

    if (token && token.onboardingCompleted && isOnboardingPage) {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }
  },
  {
    callbacks: {
      authorized: ({ token }) => !!token,
    },
    pages: {
      signIn: "/login",
    },
  }
);

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/journal/:path*",
    "/insights/:path*",
    "/chat/:path*",
    "/onboarding/:path*"
  ],
};
