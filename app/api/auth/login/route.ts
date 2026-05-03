import { NextRequest, NextResponse } from "next/server"
import { SignJWT } from "jose"

function getSecret() {
  return new TextEncoder().encode(process.env.JWT_SECRET ?? "fallback-secret")
}

export async function POST(req: NextRequest) {
  const { username, password } = await req.json()

  const validUser = process.env.AUTH_USERNAME ?? "admin"
  const validPass = process.env.AUTH_PASSWORD ?? "changeme"

  if (username !== validUser || password !== validPass) {
    return NextResponse.json({ error: "Username atau password salah" }, { status: 401 })
  }

  const token = await new SignJWT({ sub: username })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecret())

  const res = NextResponse.json({ ok: true })
  res.cookies.set("session", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 7, // 7 days
    path: "/",
  })
  return res
}
