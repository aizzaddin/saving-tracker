"use client"

import { usePathname } from "next/navigation"

const pageTitles: Record<string, string> = {
  "/": "Dashboard",
  "/assets": "Aset",
  "/cashflow": "Cashflow",
  "/planning": "Planning",
}

export default function Header() {
  const pathname = usePathname()
  const title = pageTitles[pathname] ?? "Tracker Nabung"

  return (
    <header className="h-14 border-b border-border bg-card flex items-center px-6">
      <h2 className="text-base font-semibold text-foreground">{title}</h2>
    </header>
  )
}
