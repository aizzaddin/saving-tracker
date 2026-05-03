"use client"

import { useEffect, useState } from "react"
import PageHeader from "@/components/layout/PageHeader"
import AssetForm from "@/components/assets/AssetForm"
import { formatRupiah } from "@/lib/utils"

const CATEGORIES = ["Semua", "Tabungan", "Saham", "Reksa Dana", "Deposito", "Crypto", "Properti", "Lainnya"]
const CAT_MAP: Record<string, string> = {
  "Tabungan": "TABUNGAN", "Saham": "SAHAM", "Reksa Dana": "REKSA_DANA",
  "Deposito": "DEPOSITO", "Crypto": "CRYPTO", "Properti": "PROPERTI", "Lainnya": "LAINNYA",
}
const CAT_LABEL: Record<string, string> = {
  TABUNGAN: "Tabungan", SAHAM: "Saham", REKSA_DANA: "Reksa Dana",
  DEPOSITO: "Deposito", CRYPTO: "Crypto", PROPERTI: "Properti", LAINNYA: "Lainnya",
}
const CAT_COLOR: Record<string, { bg: string; text: string }> = {
  TABUNGAN:  { bg: "#EEF0FB", text: "#2E348A" },
  SAHAM:     { bg: "#EAF1F9", text: "#2F6BA6" },
  REKSA_DANA:{ bg: "#FAF1DE", text: "#B07514" },
  DEPOSITO:  { bg: "#E7F3EC", text: "#1F6E42" },
  CRYPTO:    { bg: "#FAEAE8", text: "#8E342C" },
  PROPERTI:  { bg: "#F4F3EE", text: "#4A463F" },
  LAINNYA:   { bg: "#F4F3EE", text: "#807A6E" },
}

const FX_SYMBOLS: Record<string, string> = {
  USD: "$", JPY: "¥", SAR: "SAR", SGD: "S$", MYR: "RM",
}

function fmtForeign(amount: number, currency: string) {
  const sym = FX_SYMBOLS[currency] ?? currency
  return `${sym}${amount.toLocaleString("en-US", { maximumFractionDigits: 2 })}`
}

interface Asset {
  id: string
  name: string
  category: string
  amount: number
  currency?: string
  originalAmount?: number | null
  notes?: string | null
  updatedAt: string
  snapshots: { id: string; amount: number; recordedAt: string }[]
}

function AreaChart({ snapshots }: { snapshots: { amount: number; recordedAt: string }[] }) {
  if (snapshots.length < 2) {
    return (
      <div className="h-[120px] flex items-center justify-center text-[13px] text-[#B5AFA1]">
        Butuh minimal 2 snapshot untuk menampilkan grafik
      </div>
    )
  }
  const vals = snapshots.map((s) => s.amount)
  const min = Math.min(...vals)
  const max = Math.max(...vals)
  const w = 600, h = 100
  const pts = vals.map((v, i) => ({
    x: (i / (vals.length - 1)) * w,
    y: h - ((v - min) / (max - min || 1)) * h,
  }))
  const pathD = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ")
  const areaD = `${pathD} L ${w} ${h} L 0 ${h} Z`
  return (
    <svg width="100%" viewBox={`0 0 ${w} ${h + 20}`} className="mt-2">
      <defs>
        <linearGradient id="ag" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#4F58B8" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#4F58B8" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0, 0.5, 1].map((t) => (
        <line key={t} x1="0" x2={w} y1={t * h} y2={t * h} stroke="#E8E5DC" strokeWidth="1" />
      ))}
      <path d={areaD} fill="url(#ag)" />
      <path d={pathD} fill="none" stroke="#4F58B8" strokeWidth="2" />
      <circle cx={pts[pts.length - 1].x} cy={pts[pts.length - 1].y} r="4" fill="#4F58B8" stroke="white" strokeWidth="2" />
    </svg>
  )
}

export default function AssetsPage() {
  const [assets, setAssets] = useState<Asset[]>([])
  const [filter, setFilter] = useState("Semua")
  const [showForm, setShowForm] = useState(false)
  const [editData, setEditData] = useState<Asset | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  async function fetchAssets() {
    setLoading(true)
    const res = await fetch("/api/assets")
    const json = await res.json()
    setAssets(json.data ?? [])
    setLoading(false)
  }

  useEffect(() => { fetchAssets() }, [])

  const filtered = filter === "Semua"
    ? assets
    : assets.filter((a) => a.category === CAT_MAP[filter])

  const total = filtered.reduce((s, a) => s + a.amount, 0)
  const selected = assets.find((a) => a.id === selectedId)

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Hapus aset "${name}"?`)) return
    const res = await fetch(`/api/assets/${id}`, { method: "DELETE" })
    const json = await res.json()
    if (json.error) { alert(json.error); return }
    if (selectedId === id) setSelectedId(null)
    fetchAssets()
  }

  return (
    <div>
      <PageHeader
        title="Aset"
        subtitle={`${assets.length} aset · total ${formatRupiah(assets.reduce((s, a) => s + a.amount, 0))}`}
        actions={
          <button
            onClick={() => { setEditData(null); setShowForm(true) }}
            className="px-3 py-[7px] text-[13px] font-medium rounded-md bg-[#1A1815] text-white hover:bg-[#2A251F] transition-colors"
          >
            + Tambah Aset
          </button>
        }
      />

      <div className="p-6 space-y-4">
        {/* Area Chart */}
        {selected && (
          <div className="bg-card rounded-lg border border-border p-[18px]" style={{ boxShadow: "0 1px 2px rgba(20,18,12,.04)" }}>
            <div className="flex items-center justify-between mb-1">
              <p className="text-[13px] font-semibold">Riwayat: {selected.name}</p>
              <button onClick={() => setSelectedId(null)} className="text-[12px] text-[#807A6E] hover:text-[#1A1815]">Tutup</button>
            </div>
            <AreaChart snapshots={selected.snapshots} />
          </div>
        )}

        {/* Filter chips */}
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((c, i) => (
            <button
              key={c}
              onClick={() => setFilter(c)}
              className="px-3 py-1 text-[12px] font-medium rounded-full border transition-colors"
              style={{
                background: filter === c ? "#1A1815" : "white",
                color: filter === c ? "white" : "#4A463F",
                borderColor: filter === c ? "#1A1815" : "#D9D5C8",
              }}
            >
              {c}
            </button>
          ))}
        </div>

        {/* Table */}
        <div className="bg-card rounded-lg border border-border overflow-hidden" style={{ boxShadow: "0 1px 2px rgba(20,18,12,.04)" }}>
          {loading ? (
            <div className="text-center py-12 text-[13px] text-[#807A6E]">Memuat data…</div>
          ) : (
            <table className="w-full border-collapse text-[13px]">
              <thead>
                <tr className="bg-[#F4F3EE]">
                  {["Nama", "Kategori", "Nilai", "Catatan", ""].map((h) => (
                    <th
                      key={h}
                      className="px-4 py-[9px] text-left text-[11px] font-medium text-[#807A6E] uppercase tracking-[.06em] border-b border-border"
                      style={{ textAlign: h === "Nilai" ? "right" : "left" }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-10 text-[#807A6E]">
                      Belum ada aset{filter !== "Semua" ? ` kategori ${filter}` : ""}
                    </td>
                  </tr>
                ) : (
                  <>
                    {filtered.map((a) => {
                      const c = CAT_COLOR[a.category] ?? CAT_COLOR.LAINNYA
                      return (
                        <tr
                          key={a.id}
                          className="border-b border-border hover:bg-[#FAFAF7] transition-colors cursor-pointer"
                          onClick={() => setSelectedId(selectedId === a.id ? null : a.id)}
                        >
                          <td className="px-4 py-[11px] font-medium text-[#1A1815]">{a.name}</td>
                          <td className="px-4 py-[11px]">
                            <span
                              className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium"
                              style={{ background: c.bg, color: c.text }}
                            >
                              {CAT_LABEL[a.category] ?? a.category}
                            </span>
                          </td>
                          <td className="px-4 py-[11px] text-right">
                            <p className="num font-medium text-[13px]">{formatRupiah(a.amount)}</p>
                            {a.currency && a.currency !== "IDR" && a.originalAmount != null && (
                              <p className="num text-[11px] text-[#807A6E] mt-0.5">{fmtForeign(a.originalAmount, a.currency)}</p>
                            )}
                          </td>
                          <td className="px-4 py-[11px] text-[#807A6E] text-[12px]">{a.notes ?? "—"}</td>
                          <td className="px-4 py-[11px] text-right">
                            <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                              <button
                                onClick={() => { setEditData(a); setShowForm(true) }}
                                className="px-2.5 py-1 text-[12px] rounded-md border border-border hover:bg-[#F4F3EE] transition-colors text-[#4A463F]"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => handleDelete(a.id, a.name)}
                                className="px-2.5 py-1 text-[12px] rounded-md border border-border hover:bg-[#FAEAE8] transition-colors text-[#B5443B]"
                              >
                                Hapus
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                    {/* Total row */}
                    <tr className="bg-[#F4F3EE]">
                      <td colSpan={2} className="px-4 py-[11px] font-semibold text-[#1A1815]">Total</td>
                      <td className="px-4 py-[11px] text-right num font-semibold text-[#1A1815]">{formatRupiah(total)}</td>
                      <td colSpan={2} className="px-4 py-[11px] text-right num text-[12px] text-[#807A6E]">
                        {filtered.length} aset
                      </td>
                    </tr>
                  </>
                )}
              </tbody>
            </table>
          )}
        </div>

        {!selected && assets.length > 0 && (
          <p className="text-[12px] text-[#807A6E]">Klik baris aset untuk melihat grafik riwayat.</p>
        )}
      </div>

      <AssetForm
        open={showForm}
        onClose={() => { setShowForm(false); setEditData(null) }}
        onSaved={fetchAssets}
        editData={editData}
      />
    </div>
  )
}
