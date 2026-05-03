"use client"

import { useEffect, useState } from "react"
import PageHeader from "@/components/layout/PageHeader"
import { formatRupiah } from "@/lib/utils"
import { CHALLENGE_WEEKS, CHALLENGE_TOTAL_USD, VOO_PRICE as VOO_PRICE_FALLBACK } from "@/lib/challenge-data"
import Link from "next/link"

interface Asset {
  id: string
  category: string
  amount: number
}

interface Transaction {
  type: string
  amount: number
  date: string
}

interface Goal {
  id: string
  name: string
  targetAmount: number
  currentAmount: number
  targetDate?: string | null
}

const CATEGORY_COLORS: Record<string, string> = {
  TABUNGAN:  "#4F58B8",
  SAHAM:     "#6593C2",
  REKSA_DANA:"#8E96D9",
  CRYPTO:    "#B07514",
  DEPOSITO:  "#2E8B57",
  PROPERTI:  "#B5443B",
  LAINNYA:   "#B5AFA1",
}
const CATEGORY_LABELS: Record<string, string> = {
  TABUNGAN: "Tabungan", SAHAM: "Saham", REKSA_DANA: "Reksa Dana",
  DEPOSITO: "Deposito", CRYPTO: "Crypto", PROPERTI: "Properti", LAINNYA: "Lainnya",
}

function fmtShort(n: number) {
  if (n >= 1_000_000_000) return `Rp ${(n / 1_000_000_000).toFixed(1).replace(".", ",")} M`
  if (n >= 1_000_000) return `Rp ${(n / 1_000_000).toFixed(1).replace(".", ",")} jt`
  if (n >= 1_000) return `Rp ${(n / 1_000).toFixed(0)} rb`
  return `Rp ${n}`
}

function getMonthStr(offset: number) {
  const d = new Date()
  d.setMonth(d.getMonth() - offset)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
}
function getMonthLabel(offset: number) {
  const d = new Date()
  d.setMonth(d.getMonth() - offset)
  return d.toLocaleDateString("id-ID", { month: "short" })
}

function DonutChart({ data, size = 140 }: { data: { name: string; value: number; color: string }[]; size?: number }) {
  const r = size / 2 - 14
  const cx = size / 2, cy = size / 2
  let acc = 0
  const total = data.reduce((s, d) => s + d.value, 0)
  if (total === 0) return <div style={{ width: size, height: size }} className="flex items-center justify-center text-xs text-[#B5AFA1]">—</div>
  const arcs = data.map((d) => {
    const start = (acc / total) * Math.PI * 2 - Math.PI / 2
    acc += d.value
    const end = (acc / total) * Math.PI * 2 - Math.PI / 2
    const large = d.value / total > 0.5 ? 1 : 0
    const x1 = cx + r * Math.cos(start), y1 = cy + r * Math.sin(start)
    const x2 = cx + r * Math.cos(end), y2 = cy + r * Math.sin(end)
    return { path: `M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2}`, color: d.color }
  })
  return (
    <svg width={size} height={size} style={{ flexShrink: 0 }}>
      {arcs.map((a, i) => (
        <path key={i} d={a.path} fill="none" stroke={a.color} strokeWidth="22" strokeLinecap="butt" />
      ))}
      <text x={cx} y={cy - 2} textAnchor="middle" fontSize="11" fill="#807A6E" fontFamily="var(--font-sans)">Total</text>
      <text x={cx} y={cy + 14} textAnchor="middle" fontSize="12" fontWeight="600" fill="#1A1815" fontFamily="var(--font-mono)">{data.length} kat</text>
    </svg>
  )
}

interface ChallengeRow { weekNumber: number; status: "BELUM" | "SUDAH" | "SKIP" }

export default function DashboardPage() {
  const [assets, setAssets] = useState<Asset[]>([])
  const [monthlyData, setMonthlyData] = useState<{ label: string; income: number; expense: number }[]>([])
  const [goals, setGoals] = useState<Goal[]>([])
  const [thisMonth, setThisMonth] = useState({ income: 0, expense: 0 })
  const [challengeRows, setChallengeRows] = useState<ChallengeRow[]>([])
  const [vooPrice, setVooPrice] = useState(VOO_PRICE_FALLBACK)
  const [usdRate, setUsdRate] = useState(16400)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const [assetsRes, goalsRes, challengeRes, vooRes, usdRes] = await Promise.all([
        fetch("/api/assets").then((r) => r.json()),
        fetch("/api/goals").then((r) => r.json()),
        fetch("/api/challenge").then((r) => r.json()),
        fetch("/api/voo-price").then((r) => r.json()),
        fetch("/api/usd-rate").then((r) => r.json()),
      ])
      setAssets(assetsRes.data ?? [])
      setGoals((goalsRes.data ?? []).slice(0, 3))
      setChallengeRows(challengeRes.data ?? [])
      if (vooRes.data?.price) setVooPrice(vooRes.data.price)
      if (usdRes.data?.rate) setUsdRate(usdRes.data.rate)

      const months = await Promise.all(
        [5, 4, 3, 2, 1, 0].map(async (i) => {
          const res = await fetch(`/api/cashflow?month=${getMonthStr(i)}`).then((r) => r.json())
          const txs: Transaction[] = res.data ?? []
          const income = txs.filter((t) => t.type === "INCOME").reduce((s, t) => s + t.amount, 0)
          const expense = txs.filter((t) => t.type === "EXPENSE").reduce((s, t) => s + t.amount, 0)
          return { label: getMonthLabel(i), income, expense }
        })
      )
      setMonthlyData(months)
      setThisMonth({ income: months[5].income, expense: months[5].expense })
      setLoading(false)
    }
    load()
  }, [])

  const challengeStatusMap = Object.fromEntries(challengeRows.map((r) => [r.weekNumber, r.status]))
  const challengeDoneUsd = CHALLENGE_WEEKS.filter((w) => challengeStatusMap[w.week] === "SUDAH").reduce((s, w) => s + w.usd, 0)
  const challengeIdr = challengeDoneUsd * usdRate
  const totalAssets = assets.reduce((s, a) => s + a.amount, 0) + challengeIdr
  const savingRate = thisMonth.income > 0
    ? (((thisMonth.income - thisMonth.expense) / thisMonth.income) * 100).toFixed(1)
    : "0"

  const allocationByCategory = Object.values(
    assets.reduce<Record<string, { name: string; value: number; color: string }>>((acc, a) => {
      if (!acc[a.category]) acc[a.category] = {
        name: CATEGORY_LABELS[a.category] ?? a.category,
        value: 0,
        color: CATEGORY_COLORS[a.category] ?? "#B5AFA1",
      }
      acc[a.category].value += a.amount
      return acc
    }, {})
  ).map((c) => ({ ...c, value: Math.round((c.value / (totalAssets || 1)) * 100) }))

  const maxCashflow = Math.max(...monthlyData.map((m) => Math.max(m.income, m.expense)), 1)

  // Challenge stats
  const challengeWeeksDone = CHALLENGE_WEEKS.filter((w) => challengeStatusMap[w.week] === "SUDAH").length
  const challengePct = Math.round((challengeWeeksDone / 52) * 100)
  const challengeVooUnits = (challengeDoneUsd / vooPrice).toFixed(3)
  const challengeRemainingUsd = CHALLENGE_TOTAL_USD - challengeDoneUsd

  const today = new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-sm text-[#807A6E]">
        Memuat data…
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle={`Ringkasan keuangan · ${today}`}
        actions={
          <Link href="/assets">
            <button className="px-3 py-[7px] text-[13px] font-medium rounded-md bg-[#1A1815] text-white hover:bg-[#2A251F] transition-colors">
              + Tambah
            </button>
          </Link>
        }
      />

      <div className="p-6 space-y-3.5">
        {/* Top row: Net Worth + 3 KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
          {/* Net Worth — dark card */}
          <div
            className="sm:col-span-2 rounded-lg p-[18px]"
            style={{ background: "linear-gradient(135deg, #1A1815 0%, #2A251F 100%)", border: "1px solid #1A1815" }}
          >
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[.08em] text-[#B5AFA1]">Net Worth</p>
                <p className="num text-[28px] font-semibold mt-2 tracking-tight text-white">{formatRupiah(totalAssets)}</p>
                <div className="flex items-center gap-2 mt-1.5">
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[11px] font-medium bg-[#E7F3EC] text-[#1F6E42]">
                    {assets.length} aset
                  </span>
                </div>
              </div>
              {/* Sparkline */}
              <div className="flex items-end gap-0.5 h-14">
                {[28, 32, 30, 38, 42, 40, 46, 52, 48, 56, 60, 64].map((h, i) => (
                  <div key={i} style={{ width: 4, height: h, background: "rgba(255,255,255,.4)", borderRadius: 1 }} />
                ))}
              </div>
            </div>
          </div>

          {/* KPI: Pemasukan */}
          <div className="bg-card rounded-lg p-4 border border-border" style={{ boxShadow: "0 1px 2px rgba(20,18,12,.04)" }}>
            <p className="text-[11px] font-medium uppercase tracking-[.08em] text-[#807A6E]">Pemasukan</p>
            <p className="num text-[22px] font-semibold mt-1.5 text-[#1F6E42]">{fmtShort(thisMonth.income)}</p>
            <p className="num text-[12px] text-[#807A6E] mt-1">bulan ini</p>
          </div>

          {/* KPI: Pengeluaran */}
          <div className="bg-card rounded-lg p-4 border border-border" style={{ boxShadow: "0 1px 2px rgba(20,18,12,.04)" }}>
            <p className="text-[11px] font-medium uppercase tracking-[.08em] text-[#807A6E]">Pengeluaran</p>
            <p className="num text-[22px] font-semibold mt-1.5 text-[#8E342C]">{fmtShort(thisMonth.expense)}</p>
            <p className="num text-[12px] text-[#807A6E] mt-1">bulan ini</p>
          </div>
        </div>

        {/* Mid row: Cashflow chart + Donut */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3.5">
          {/* Cashflow Bar Chart */}
          <div className="md:col-span-3 bg-card rounded-lg border border-border p-[18px]" style={{ boxShadow: "0 1px 2px rgba(20,18,12,.04)" }}>
            <div className="flex items-center justify-between mb-4">
              <p className="text-[13px] font-semibold text-[#1A1815]">Cashflow 6 Bulan</p>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#F4F3EE] text-[#4A463F]">Bulanan</span>
            </div>
            <div className="flex items-end gap-4 h-[140px]">
              {monthlyData.map((m, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1">
                  <div className="flex gap-1 items-end" style={{ height: 120 }}>
                    <div
                      style={{ width: 14, height: `${(m.income / maxCashflow) * 120}px`, background: "#2E8B57", borderRadius: "2px 2px 0 0", minHeight: 2 }}
                    />
                    <div
                      style={{ width: 14, height: `${(m.expense / maxCashflow) * 120}px`, background: "#B5443B", borderRadius: "2px 2px 0 0", opacity: 0.85, minHeight: 2 }}
                    />
                  </div>
                  <p className="text-[11px] text-[#807A6E]">{m.label}</p>
                </div>
              ))}
            </div>
            <div className="flex gap-4 mt-3 text-[11px] text-[#807A6E]">
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-[2px] bg-[#2E8B57] inline-block" /> Pemasukan</span>
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-[2px] bg-[#B5443B] inline-block" /> Pengeluaran</span>
            </div>
          </div>

          {/* Donut Chart */}
          <div className="md:col-span-2 bg-card rounded-lg border border-border p-[18px]" style={{ boxShadow: "0 1px 2px rgba(20,18,12,.04)" }}>
            <div className="flex items-center justify-between mb-4">
              <p className="text-[13px] font-semibold text-[#1A1815]">Alokasi Aset</p>
              <span className="num text-[12px] text-[#807A6E]">{fmtShort(totalAssets)}</span>
            </div>
            {allocationByCategory.length === 0 ? (
              <p className="text-sm text-[#B5AFA1] text-center py-8">Belum ada aset</p>
            ) : (
              <div className="flex gap-4 items-center">
                <DonutChart data={allocationByCategory} size={130} />
                <div className="flex-1 flex flex-col gap-[7px]">
                  {allocationByCategory.map((a) => (
                    <div key={a.name} className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-[2px] flex-shrink-0" style={{ background: a.color }} />
                      <span className="flex-1 text-[12px] text-[#1A1815]">{a.name}</span>
                      <span className="num text-[12px] font-medium">{a.value}%</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Bottom row: Goals + Challenge side by side */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3.5">
          {/* Goals */}
          <div className="md:col-span-3 bg-card rounded-lg border border-border p-[18px]" style={{ boxShadow: "0 1px 2px rgba(20,18,12,.04)" }}>
            <div className="flex items-center justify-between mb-4">
              <p className="text-[13px] font-semibold text-[#1A1815]">Top Goals</p>
              <Link href="/planning" className="text-[12px] text-[#807A6E] hover:text-[#1A1815] transition-colors">
                Lihat semua →
              </Link>
            </div>
            {goals.length === 0 ? (
              <p className="text-sm text-[#B5AFA1] text-center py-6">Belum ada target finansial</p>
            ) : (
              <div className="flex flex-col gap-4">
                {goals.map((g) => {
                  const pct = Math.min(Math.round((g.currentAmount / g.targetAmount) * 100), 100)
                  const isHigh = pct >= 70
                  return (
                    <div key={g.id}>
                      <div className="flex justify-between items-start mb-[6px]">
                        <div>
                          <p className="text-[13px] font-medium text-[#1A1815]">{g.name}</p>
                          {g.targetDate && (
                            <p className="text-[12px] text-[#807A6E] mt-0.5">
                              Target {new Date(g.targetDate).toLocaleDateString("id-ID", { month: "short", year: "numeric" })}
                            </p>
                          )}
                        </div>
                        <div className="text-right">
                          <p className="num text-[13px] font-medium">{fmtShort(g.currentAmount)}</p>
                          <p className="num text-[12px] text-[#807A6E]">/ {fmtShort(g.targetAmount)} · {pct}%</p>
                        </div>
                      </div>
                      <div className="h-[6px] rounded-full overflow-hidden bg-[#EFEDE6]">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${pct}%`, background: isHigh ? "#2E8B57" : "#4F58B8" }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* 52-Week Challenge Summary */}
          <div
            className="md:col-span-2 rounded-lg p-[18px] flex flex-col"
            style={{ background: "linear-gradient(135deg, #3D45A0 0%, #4F58B8 100%)", border: "1px solid #3D45A0", boxShadow: "0 1px 2px rgba(20,18,12,.04)" }}
          >
            <div className="flex items-center justify-between mb-3">
              <p className="text-[13px] font-semibold text-white">52-Week VOO Challenge</p>
              <Link href="/challenge" className="text-[11px] text-[#B8BCEE] hover:text-white transition-colors">
                Detail →
              </Link>
            </div>

            {/* 4 mini stats */}
            <div className="grid grid-cols-2 gap-2.5 mb-4">
              <div>
                <p className="num text-[18px] font-semibold text-white">${challengeDoneUsd}</p>
                <p className="text-[11px] text-[#B8BCEE]">terkumpul</p>
              </div>
              <div>
                <p className="num text-[18px] font-semibold text-white">{challengeWeeksDone}<span className="text-[13px] font-normal text-[#B8BCEE]">/52</span></p>
                <p className="text-[11px] text-[#B8BCEE]">minggu selesai</p>
              </div>
              <div>
                <p className="num text-[18px] font-semibold text-white">{challengeVooUnits}</p>
                <p className="text-[11px] text-[#B8BCEE]">unit VOO</p>
              </div>
              <div>
                <p className="num text-[18px] font-semibold text-white">${challengeRemainingUsd}</p>
                <p className="text-[11px] text-[#B8BCEE]">sisa</p>
              </div>
            </div>

            {/* Progress bar */}
            <div className="mb-3">
              <div className="flex justify-between text-[11px] text-[#B8BCEE] mb-1">
                <span>{challengePct}% selesai</span>
                <span>${CHALLENGE_TOTAL_USD} target</span>
              </div>
              <div className="h-1.5 rounded-full bg-[rgba(255,255,255,.2)] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: `${challengePct}%`, background: "rgba(255,255,255,.75)" }}
                />
              </div>
            </div>

            {/* Mini week dots — 52 dots in 4 rows */}
            <div className="grid gap-[3px] mt-auto" style={{ gridTemplateColumns: "repeat(13, 1fr)" }}>
              {CHALLENGE_WEEKS.map((w) => {
                const st = challengeStatusMap[w.week]
                return (
                  <div
                    key={w.week}
                    className="rounded-[2px]"
                    style={{
                      height: 6,
                      background: st === "SUDAH"
                        ? "#6EE7A0"
                        : st === "SKIP"
                        ? "rgba(255,255,255,.2)"
                        : "rgba(255,255,255,.15)",
                    }}
                  />
                )
              })}
            </div>
            <div className="flex gap-3 mt-2 text-[10px] text-[#B8BCEE]">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-[1px] bg-[#6EE7A0] inline-block" />Sudah</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-[1px] bg-[rgba(255,255,255,.2)] inline-block" />Belum/Skip</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
