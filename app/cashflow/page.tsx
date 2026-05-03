"use client"

import { useEffect, useState } from "react"
import PageHeader from "@/components/layout/PageHeader"
import TransactionForm from "@/components/cashflow/TransactionForm"
import { formatRupiah } from "@/lib/utils"

interface Transaction {
  id: string
  type: string
  category: string
  amount: number
  description?: string | null
  date: string
}

const ALL_CATEGORIES = [
  "Semua", "Gaji", "Freelance", "Investasi", "Bisnis",
  "Makanan", "Transportasi", "Belanja", "Kesehatan",
  "Hiburan", "Tagihan", "Pendidikan", "Lainnya",
]

function getMonthOptions() {
  const options = []
  const now = new Date()
  for (let i = 0; i < 6; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
    const label = d.toLocaleDateString("id-ID", { month: "long", year: "numeric" })
    options.push({ value, label })
  }
  return options
}

export default function CashflowPage() {
  const monthOptions = getMonthOptions()
  const [month, setMonth] = useState(monthOptions[0].value)
  const [category, setCategory] = useState("Semua")
  const [allTxns, setAllTxns] = useState<Transaction[]>([])
  const [showForm, setShowForm] = useState(false)
  const [editData, setEditData] = useState<Transaction | null>(null)
  const [loading, setLoading] = useState(true)

  async function fetchTxns() {
    setLoading(true)
    const res = await fetch(`/api/cashflow?month=${month}`)
    const json = await res.json()
    setAllTxns(json.data ?? [])
    setLoading(false)
  }

  useEffect(() => { fetchTxns() }, [month])

  const txns = category === "Semua" ? allTxns : allTxns.filter((t) => t.category === category)
  const income = txns.filter((t) => t.type === "INCOME").reduce((s, t) => s + t.amount, 0)
  const expense = txns.filter((t) => t.type === "EXPENSE").reduce((s, t) => s + t.amount, 0)
  const savingRate = income > 0 ? ((income - expense) / income * 100).toFixed(0) : "0"

  const selectedMonthLabel = monthOptions.find((m) => m.value === month)?.label ?? ""

  async function handleDelete(id: string) {
    if (!confirm("Hapus transaksi ini?")) return
    await fetch(`/api/cashflow/${id}`, { method: "DELETE" })
    fetchTxns()
  }

  return (
    <div>
      <PageHeader
        title="Cashflow"
        subtitle={`${selectedMonthLabel} · ${txns.length} transaksi`}
        actions={
          <div className="flex items-center gap-2">
            <select
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="px-2.5 py-[6px] text-[12px] border border-border rounded-md bg-card text-[#1A1815] outline-none"
            >
              {monthOptions.map((m) => (
                <option key={m.value} value={m.value}>{m.label}</option>
              ))}
            </select>
            <button
              onClick={() => { setEditData(null); setShowForm(true) }}
              className="px-3 py-[7px] text-[13px] font-medium rounded-md bg-[#1A1815] text-white hover:bg-[#2A251F] transition-colors"
            >
              + Transaksi
            </button>
          </div>
        }
      />

      <div className="p-6 space-y-4">
        {/* KPI cards */}
        <div className="grid grid-cols-3 gap-3.5">
          <div className="bg-card rounded-lg border border-border p-4" style={{ boxShadow: "0 1px 2px rgba(20,18,12,.04)" }}>
            <p className="text-[11px] font-medium uppercase tracking-[.08em] text-[#2E8B57]">Pemasukan</p>
            <p className="num text-[22px] font-semibold mt-1.5 text-[#1F6E42]">{formatRupiah(income)}</p>
            <p className="num text-[12px] text-[#807A6E] mt-1">
              {txns.filter((t) => t.type === "INCOME").length} transaksi
            </p>
          </div>
          <div className="bg-card rounded-lg border border-border p-4" style={{ boxShadow: "0 1px 2px rgba(20,18,12,.04)" }}>
            <p className="text-[11px] font-medium uppercase tracking-[.08em] text-[#B5443B]">Pengeluaran</p>
            <p className="num text-[22px] font-semibold mt-1.5 text-[#8E342C]">{formatRupiah(expense)}</p>
            <p className="num text-[12px] text-[#807A6E] mt-1">
              {txns.filter((t) => t.type === "EXPENSE").length} transaksi
            </p>
          </div>
          <div className="bg-card rounded-lg border border-border p-4" style={{ boxShadow: "0 1px 2px rgba(20,18,12,.04)" }}>
            <p className="text-[11px] font-medium uppercase tracking-[.08em] text-[#807A6E]">Net Bulan Ini</p>
            <p className={`num text-[22px] font-semibold mt-1.5 ${income - expense >= 0 ? "text-[#1F6E42]" : "text-[#8E342C]"}`}>
              {formatRupiah(income - expense)}
            </p>
            <p className="num text-[12px] text-[#807A6E] mt-1">Saving rate {savingRate}%</p>
          </div>
        </div>

        {/* Category filter chips */}
        <div className="flex flex-wrap gap-1.5 items-center">
          <span className="text-[11px] font-medium uppercase tracking-[.08em] text-[#807A6E] mr-1">Kategori</span>
          {ALL_CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className="px-2.5 py-1 text-[11px] font-medium rounded-full border transition-colors"
              style={{
                background: category === c ? "#1A1815" : "white",
                color: category === c ? "white" : "#4A463F",
                borderColor: category === c ? "#1A1815" : "#D9D5C8",
              }}
            >
              {c}
            </button>
          ))}
        </div>

        {/* Transaction table */}
        <div className="bg-card rounded-lg border border-border overflow-hidden" style={{ boxShadow: "0 1px 2px rgba(20,18,12,.04)" }}>
          {loading ? (
            <div className="text-center py-12 text-[13px] text-[#807A6E]">Memuat data…</div>
          ) : (
            <table className="w-full border-collapse text-[13px]">
              <thead>
                <tr className="bg-[#F4F3EE]">
                  {["Tanggal", "Kategori", "Deskripsi", "Jumlah", ""].map((h) => (
                    <th
                      key={h}
                      className="px-4 py-[9px] text-left text-[11px] font-medium text-[#807A6E] uppercase tracking-[.06em] border-b border-border"
                      style={{ textAlign: h === "Jumlah" ? "right" : "left" }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {txns.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-10 text-[#807A6E]">
                      Tidak ada transaksi
                    </td>
                  </tr>
                ) : (
                  txns.map((t) => (
                    <tr key={t.id} className="border-b border-border hover:bg-[#FAFAF7] transition-colors">
                      <td className="px-4 py-[11px] num text-[#807A6E]">
                        {new Date(t.date).toLocaleDateString("id-ID", { day: "numeric", month: "short" })}
                      </td>
                      <td className="px-4 py-[11px] text-[#1A1815]">{t.category}</td>
                      <td className="px-4 py-[11px] text-[#4A463F]">{t.description ?? "—"}</td>
                      <td className="px-4 py-[11px] text-right num font-medium" style={{ color: t.type === "INCOME" ? "#1F6E42" : "#1A1815" }}>
                        {t.type === "INCOME" ? "+" : "−"} {formatRupiah(t.amount)}
                      </td>
                      <td className="px-4 py-[11px] text-right">
                        <div className="flex justify-end gap-1">
                          <button
                            onClick={() => { setEditData(t); setShowForm(true) }}
                            className="px-2.5 py-1 text-[12px] rounded-md border border-border hover:bg-[#F4F3EE] transition-colors text-[#4A463F]"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(t.id)}
                            className="px-2.5 py-1 text-[12px] rounded-md border border-border hover:bg-[#FAEAE8] transition-colors text-[#B5443B]"
                          >
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <TransactionForm
        open={showForm}
        onClose={() => { setShowForm(false); setEditData(null) }}
        onSaved={fetchTxns}
        editData={editData}
      />
    </div>
  )
}
