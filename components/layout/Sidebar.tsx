"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import { formatRupiah } from "@/lib/utils"
import { CHALLENGE_WEEKS } from "@/lib/challenge-data"

const NAV_ITEMS = [
  {
    key: "dashboard",
    label: "Dashboard",
    href: "/",
    icon: (
      <svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor">
        <path d="M3 9.5L10 4l7 5.5V16a1 1 0 01-1 1h-3v-5H7v5H4a1 1 0 01-1-1V9.5z" />
      </svg>
    ),
  },
  {
    key: "assets",
    label: "Aset",
    href: "/assets",
    icon: (
      <svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor">
        <path d="M3 5a2 2 0 012-2h10a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V5zm2 1v8h10V6H5zm2 2h6v1.5H7V8zm0 3h6v1.5H7V11z" />
      </svg>
    ),
  },
  {
    key: "cashflow",
    label: "Cashflow",
    href: "/cashflow",
    icon: (
      <svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor">
        <path d="M3 6h11l-2-2 1-1 4 4-4 4-1-1 2-2H3V6zm14 8H6l2 2-1 1-4-4 4-4 1 1-2 2h11v2z" />
      </svg>
    ),
  },
  {
    key: "planning",
    label: "Planning",
    href: "/planning",
    icon: (
      <svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor">
        <path d="M10 2a8 8 0 100 16 8 8 0 000-16zm0 2a6 6 0 110 12A6 6 0 0110 4zm0 2a4 4 0 100 8 4 4 0 000-8zm0 2a2 2 0 110 4 2 2 0 010-4z" />
      </svg>
    ),
  },
  {
    key: "challenge",
    label: "Challenge",
    href: "/challenge",
    icon: (
      <svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor">
        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
      </svg>
    ),
  },
]

export default function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const [netWorth, setNetWorth] = useState<number | null>(null)

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" })
    router.replace("/login")
  }

  async function fetchNetWorth() {
    const [assetsRes, challengeRes, usdRes] = await Promise.all([
      fetch("/api/assets").then((r) => r.json()),
      fetch("/api/challenge").then((r) => r.json()),
      fetch("/api/usd-rate").then((r) => r.json()),
    ])

    const assetsTotal = (assetsRes.data ?? []).reduce((s: number, a: any) => s + a.amount, 0)

    const doneWeeks: Set<number> = new Set(
      (challengeRes.data ?? [])
        .filter((r: any) => r.status === "SUDAH")
        .map((r: any) => r.weekNumber)
    )
    const challengeUsd = CHALLENGE_WEEKS
      .filter((w) => doneWeeks.has(w.week))
      .reduce((s, w) => s + w.usd, 0)
    const usdRate: number = usdRes.data?.rate ?? 16400
    const challengeIdr = challengeUsd * usdRate

    setNetWorth(assetsTotal + challengeIdr)
  }

  useEffect(() => {
    fetchNetWorth().catch(() => {})
  }, [pathname])

  useEffect(() => {
    const handler = () => fetchNetWorth().catch(() => {})
    window.addEventListener("networth-update", handler)
    return () => window.removeEventListener("networth-update", handler)
  }, [])

  function isActive(href: string) {
    if (href === "/") return pathname === "/"
    return pathname.startsWith(href)
  }

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex fixed left-0 top-0 bottom-0 w-[208px] flex-col bg-card border-r border-border z-30">
        {/* Logo */}
        <div className="flex items-center gap-2.5 px-4 py-4 pb-5">
          <div
            className="num w-7 h-7 rounded-[7px] flex items-center justify-center text-sm font-bold text-white"
            style={{ background: "#1A1815" }}
          >
            T
          </div>
          <span className="font-semibold text-sm tracking-tight">Tracker</span>
        </div>

        {/* Nav */}
        <nav className="flex flex-col gap-0.5 px-3">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.href)
            return (
              <Link
                key={item.key}
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 px-2.5 py-[7px] rounded-md text-[13px] transition-colors",
                  active
                    ? "bg-[#F4F3EE] text-[#1A1815] font-medium"
                    : "text-[#4A463F] hover:bg-[#F4F3EE] hover:text-[#1A1815]"
                )}
              >
                <span className={cn("opacity-70", active && "opacity-100")}>
                  {item.icon}
                </span>
                {item.label}
              </Link>
            )
          })}
        </nav>

        {/* Net Worth footer */}
        <div className="mt-auto mx-3 mb-4 px-3 py-3 border-t border-border">
          <p className="text-[11px] font-medium uppercase tracking-[.08em] text-[#807A6E] mb-1.5">
            Net Worth
          </p>
          {netWorth !== null ? (
            <p className="num text-[15px] font-semibold text-[#1A1815]">
              {formatRupiah(netWorth)}
            </p>
          ) : (
            <p className="num text-[15px] font-semibold text-[#B5AFA1]">—</p>
          )}
          <button
            onClick={handleLogout}
            className="mt-3 flex items-center gap-1.5 text-[12px] text-[#807A6E] hover:text-[#B5443B] transition-colors"
          >
            <svg width="14" height="14" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M3 4a1 1 0 011-1h6a1 1 0 110 2H5v10h5a1 1 0 110 2H4a1 1 0 01-1-1V4zm10.293 3.293a1 1 0 011.414 0L17 9.586a1 1 0 010 1.414l-2.293 2.293a1 1 0 01-1.414-1.414L14.586 11H9a1 1 0 110-2h5.586l-1.293-1.293a1 1 0 010-1.414z" clipRule="evenodd"/>
            </svg>
            Keluar
          </button>
        </div>
      </aside>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-card border-t border-border flex">
        {NAV_ITEMS.map((item) => {
          const active = isActive(item.href)
          return (
            <Link
              key={item.key}
              href={item.href}
              className={cn(
                "flex-1 flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-colors",
                active ? "text-[#4F58B8]" : "text-[#807A6E]"
              )}
            >
              {item.icon}
              {item.label}
            </Link>
          )
        })}
      </nav>
    </>
  )
}
