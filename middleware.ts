import { NextRequest, NextResponse } from "next/server"
import { jwtVerify } from "jose"

const PUBLIC_PATHS = ["/login", "/api/auth/login", "/api/telegram"]

function getSecret() {
  return new TextEncoder().encode(process.env.JWT_SECRET ?? "fallback-secret")
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl

  // Always allow public paths and static assets
  if (PUBLIC_PATHS.some((p) => pathname.startsWith(p))) {
    return NextResponse.next()
  }

  const token = req.cookies.get("session")?.value

  if (token) {
    try {
      await jwtVerify(token, getSecret())
      return NextResponse.next()
    } catch {}
  }

  // API routes return 401 instead of redirect
  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ data: null, error: "Unauthorized" }, { status: 401 })
  }

  const loginUrl = req.nextUrl.clone()
  loginUrl.pathname = "/login"
  return NextResponse.redirect(loginUrl)
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
}
