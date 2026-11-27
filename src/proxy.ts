import { Role } from "@prisma/client";
import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/lib/auth.config";

const { auth } = NextAuth(authConfig);

const AUTH_PAGES = ["/login", "/register"];
const CUSTOMER_PROTECTED_PREFIXES = ["/orders", "/checkout"];

export const proxy = auth((request) => {
  const { pathname, search } = request.nextUrl;
  const user = request.auth?.user;

  if (AUTH_PAGES.some((page) => pathname === page)) {
    if (user) {
      const target =
        user.role === Role.ADMIN
          ? "/admin"
          : user.role === Role.SALES_EXECUTIVE
            ? "/admin/leads"
            : "/";
      return NextResponse.redirect(new URL(target, request.url));
    }
    return NextResponse.next();
  }

  if (pathname.startsWith("/admin")) {
    if (!user) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("callbackUrl", `${pathname}${search}`);
      return NextResponse.redirect(loginUrl);
    }

    if (user.role === Role.CUSTOMER) {
      return NextResponse.redirect(new URL("/", request.url));
    }

    if (
      user.role === Role.SALES_EXECUTIVE &&
      !pathname.startsWith("/admin/leads")
    ) {
      return NextResponse.redirect(new URL("/admin/leads", request.url));
    }

    return NextResponse.next();
  }

  if (
    CUSTOMER_PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix)) &&
    !user
  ) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("callbackUrl", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/login",
    "/register",
    "/admin/:path*",
    "/orders/:path*",
    "/checkout/:path*",
  ],
};
