"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"

export default function LoginPage() {
  const router = useRouter()
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    setLoading(true)
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      })
      const json = await res.json()
      if (!res.ok) {
        setError(json.error ?? "Login gagal")
        return
      }
      router.replace("/")
      router.refresh()
    } catch {
      setError("Terjadi kesalahan, coba lagi")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{ background: "#FAFAF7" }}
    >
      <div className="w-full max-w-[360px]">
        {/* Logo */}
        <div className="flex items-center gap-2.5 mb-8 justify-center">
          <div
            className="w-8 h-8 rounded-[8px] flex items-center justify-center text-[15px] font-bold text-white"
            style={{ background: "#1A1815" }}
          >
            T
          </div>
          <span className="font-semibold text-[16px] tracking-tight text-[#1A1815]">Tracker</span>
        </div>

        {/* Card */}
        <div
          className="bg-white rounded-xl border border-[#E8E5DC] p-8"
          style={{ boxShadow: "0 2px 8px rgba(20,18,12,.08)" }}
        >
          <h1 className="text-[18px] font-semibold text-[#1A1815] mb-1">Masuk</h1>
          <p className="text-[13px] text-[#807A6E] mb-6">Savings Tracker — akun pribadi</p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label className="block text-[12px] font-medium text-[#4A463F] mb-1.5">
                Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin"
                autoComplete="username"
                required
                className="w-full px-3 py-2.5 text-[13px] border border-[#D9D5C8] rounded-lg bg-white outline-none focus:border-[#4F58B8] focus:ring-2 focus:ring-[#4F58B8]/10 transition-all"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#4A463F] mb-1.5">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                required
                className="w-full px-3 py-2.5 text-[13px] border border-[#D9D5C8] rounded-lg bg-white outline-none focus:border-[#4F58B8] focus:ring-2 focus:ring-[#4F58B8]/10 transition-all"
              />
            </div>

            {error && (
              <p className="text-[12px] text-[#8E342C] bg-[#FAEAE8] px-3 py-2 rounded-lg">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg text-[13px] font-medium bg-[#1A1815] text-white hover:bg-[#2A251F] disabled:opacity-60 transition-colors mt-1"
            >
              {loading ? "Masuk…" : "Masuk"}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
