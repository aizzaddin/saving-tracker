"use client"

import { useEffect, useState } from "react"
import PageHeader from "@/components/layout/PageHeader"
import GoalForm from "@/components/planning/GoalForm"
import { formatRupiah } from "@/lib/utils"

interface Goal {
  id: string
  name: string
  targetAmount: number
  currentAmount: number
  targetDate?: string | null
  notes?: string | null
}

function fmtShort(n: number) {
  if (n >= 1_000_000_000) return `Rp ${(n / 1_000_000_000).toFixed(2).replace(".", ",")} M`
  if (n >= 1_000_000) return `Rp ${(n / 1_000_000).toFixed(1).replace(".", ",")} jt`
  if (n >= 1_000) return `Rp ${(n / 1_000).toFixed(0)} rb`
  return `Rp ${n}`
}

function getMonthStr(offset: number) {
  const d = new Date()
  d.setMonth(d.getMonth() - offset)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
}

async function fetchAvgMonthlySaving(): Promise<number> {
  const nets = await Promise.all(
    [0, 1, 2].map(async (i) => {
      const res = await fetch(`/api/cashflow?month=${getMonthStr(i)}`).then((r) => r.json())
      const txs = res.data ?? []
      const income = txs.filter((t: any) => t.type === "INCOME").reduce((s: number, t: any) => s + t.amount, 0)
      const expense = txs.filter((t: any) => t.type === "EXPENSE").reduce((s: number, t: any) => s + t.amount, 0)
      return income - expense
    })
  )
  const pos = nets.filter((n) => n > 0)
  return pos.length ? pos.reduce((a, b) => a + b, 0) / pos.length : 0
}

export default function PlanningPage() {
  const [goals, setGoals] = useState<Goal[]>([])
  const [avgSaving, setAvgSaving] = useState(0)
  const [showForm, setShowForm] = useState(false)
  const [editTarget, setEditTarget] = useState<Goal | null>(null)
  const [loading, setLoading] = useState(true)

  async function fetchGoals() {
    setLoading(true)
    const res = await fetch("/api/goals")
    const json = await res.json()
    setGoals(json.data ?? [])
    setLoading(false)
  }

  useEffect(() => {
    fetchGoals()
    fetchAvgMonthlySaving().then(setAvgSaving)
  }, [])

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Hapus target "${name}"?`)) return
    await fetch(`/api/goals/${id}`, { method: "DELETE" })
    fetchGoals()
  }

  return (
    <div>
      <PageHeader
        title="Planning"
        subtitle={`${goals.length} target finansial aktif`}
        actions={
          <button
            onClick={() => { setEditTarget(null); setShowForm(true) }}
            className="px-3 py-[7px] text-[13px] font-medium rounded-md bg-[#1A1815] text-white hover:bg-[#2A251F] transition-colors"
          >
            + Tambah Goal
          </button>
        }
      />

      <div className="p-6">
        {/* Avg saving info */}
        {avgSaving > 0 && (
          <div className="flex items-center gap-2 mb-4 text-[13px] text-[#807A6E]">
            <svg width="16" height="16" viewBox="0 0 20 20" fill="#2E8B57"><path d="M10 2a8 8 0 100 16A8 8 0 0010 2zm1 11H9v-4h2v4zm0-6H9V5h2v2z"/></svg>
            Rata-rata saving bersih 3 bulan terakhir:{" "}
            <span className="num font-semibold text-[#1F6E42]">{formatRupiah(avgSaving)}</span>/bulan
            — digunakan untuk estimasi waktu tercapai
          </div>
        )}

        {loading ? (
          <div className="text-center py-16 text-[13px] text-[#807A6E]">Memuat data…</div>
        ) : goals.length === 0 ? (
          <div className="text-center py-16 text-[13px] text-[#807A6E]">
            Belum ada target finansial. Yuk buat target pertama kamu!
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {goals.map((g) => {
              const pct = Math.min(Math.round((g.currentAmount / g.targetAmount) * 100), 100)
              const remaining = g.targetAmount - g.currentAmount
              const isHigh = pct >= 70
              const isComplete = pct >= 100
              const monthsLeft = avgSaving > 0 && remaining > 0 ? Math.ceil(remaining / avgSaving) : null
              const etaLabel = isComplete ? "Tercapai" : monthsLeft ? `${monthsLeft} bulan lagi` : "—"
              const etaTone = isComplete ? { bg: "#E7F3EC", text: "#1F6E42" }
                : monthsLeft && monthsLeft <= 3 ? { bg: "#EEF0FB", text: "#2E348A" }
                : { bg: "#F4F3EE", text: "#807A6E" }

              return (
                <div
                  key={g.id}
                  className="bg-card rounded-lg border border-border p-[18px]"
                  style={{ boxShadow: "0 1px 2px rgba(20,18,12,.04)" }}
                >
                  {/* Header */}
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-[15px] font-semibold text-[#1A1815]">{g.name}</p>
                      {g.targetDate && (
                        <p className="text-[12px] text-[#807A6E] mt-0.5">
                          Target {new Date(g.targetDate).toLocaleDateString("id-ID", { month: "short", year: "numeric" })}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium"
                        style={{ background: etaTone.bg, color: etaTone.text }}
                      >
                        {isComplete ? "Selesai 🎉" : etaLabel}
                      </span>
                      <button
                        onClick={() => setEditTarget(g)}
                        className="p-1.5 rounded-md border border-border hover:bg-[#F4F3EE] transition-colors text-[#807A6E]"
                      >
                        <svg width="14" height="14" viewBox="0 0 20 20" fill="currentColor">
                          <path d="M13.586 3.586a2 2 0 112.828 2.828l-9.9 9.9-3.414.586.586-3.414 9.9-9.9z"/>
                        </svg>
                      </button>
                      <button
                        onClick={() => handleDelete(g.id, g.name)}
                        className="p-1.5 rounded-md border border-border hover:bg-[#FAEAE8] transition-colors text-[#B5443B]"
                      >
                        <svg width="14" height="14" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd"/>
                        </svg>
                      </button>
                    </div>
                  </div>

                  {/* Progress */}
                  <div className="mt-4">
                    <div className="flex items-baseline justify-between mb-1.5">
                      <span className="num text-[18px] font-semibold text-[#1A1815]">{fmtShort(g.currentAmount)}</span>
                      <span className="num text-[12px] text-[#807A6E]">/ {fmtShort(g.targetAmount)}</span>
                    </div>
                    <div className="h-2 rounded-full overflow-hidden bg-[#EFEDE6]">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${pct}%`, background: isHigh ? "#2E8B57" : "#4F58B8" }}
                      />
                    </div>
                    <div className="flex justify-between mt-1.5">
                      <span className="num text-[12px] text-[#807A6E]">{pct}% tercapai</span>
                      {!isComplete && <span className="num text-[12px] text-[#807A6E]">sisa {fmtShort(remaining)}</span>}
                    </div>
                  </div>

                  {/* Footer stats */}
                  <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-border">
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-[.08em] text-[#807A6E] mb-1">
                        Avg saving / bln
                      </p>
                      <p className="num text-[13px] font-medium text-[#1A1815]">
                        {avgSaving > 0 ? fmtShort(avgSaving) : "—"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-[.08em] text-[#807A6E] mb-1">
                        Estimasi selesai
                      </p>
                      <p className="num text-[13px] font-medium text-[#1A1815]">
                        {isComplete ? "Sudah 🎉" : monthsLeft ? `${monthsLeft} bulan lagi` : "—"}
                      </p>
                    </div>
                  </div>

                  {g.notes && (
                    <p className="text-[12px] text-[#807A6E] italic mt-3">{g.notes}</p>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      <GoalForm
        open={showForm}
        onClose={() => setShowForm(false)}
        onSaved={fetchGoals}
      />
      {editTarget && (
        <GoalForm
          open={!!editTarget}
          onClose={() => setEditTarget(null)}
          onSaved={() => { fetchGoals(); setEditTarget(null) }}
          editData={editTarget}
        />
      )}
    </div>
  )
}
