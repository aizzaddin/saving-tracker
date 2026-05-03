"use client"

import { usePathname } from "next/navigation"
import Sidebar from "./Sidebar"

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const isAuth = pathname === "/login"

  if (isAuth) {
    return <div className="flex-1">{children}</div>
  }

  return (
    <>
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 md:pl-[208px] pb-16 md:pb-0">
        {children}
      </div>
    </>
  )
}
