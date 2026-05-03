"use client"

import { useEffect, useState } from "react"
import PageHeader from "@/components/layout/PageHeader"
import { CHALLENGE_WEEKS as WEEKS, CHALLENGE_TOTAL_USD as TOTAL_USD, VOO_PRICE as VOO_PRICE_FALLBACK } from "@/lib/challenge-data"


type Status = "BELUM" | "SUDAH" | "SKIP"

interface WeekData {
  weekNumber: number
  status: Status
  savedAt?: string | null
  notes?: string | null
}

function usdTone(usd: number) {
  if (usd < 10) return { bg: "#F1EFE8", text: "#4A463F" }
  if (usd <= 30) return { bg: "#EAF1F9", text: "#2F6BA6" }
  if (usd <= 60) return { bg: "#D6E5F2", text: "#1E4F80" }
  return { bg: "#3D45A0", text: "#FFFFFF" }
}

function statusOverlay(status: Status) {
  if (status === "SUDAH") return "rgba(46,139,87,0.18)"
  if (status === "SKIP") return "rgba(181,68,59,0.16)"
  return "transparent"
}

function fmtUsd(n: number) {
  return `$${n.toLocaleString("en-US")}`
}

export default function ChallengePage() {
  const [weekData, setWeekData] = useState<Record<number, WeekData>>({})
  const [loading, setLoading] = useState(true)
  const [vooPrice, setVooPrice] = useState(VOO_PRICE_FALLBACK)
  const [vooPriceFetchedAt, setVooPriceFetchedAt] = useState<string | null>(null)
  const [usdRate, setUsdRate] = useState(16400)
  const [modalWeek, setModalWeek] = useState<number | null>(null)
  const [modalStatus, setModalStatus] = useState<Status>("BELUM")
  const [modalNotes, setModalNotes] = useState("")
  const [saving, setSaving] = useState(false)

  async function fetchData() {
    const [challengeRes, vooRes, usdRes] = await Promise.all([
      fetch("/api/challenge").then((r) => r.json()),
      fetch("/api/voo-price").then((r) => r.json()),
      fetch("/api/usd-rate").then((r) => r.json()),
    ])
    const map: Record<number, WeekData> = {}
    for (const row of challengeRes.data ?? []) {
      map[row.weekNumber] = row
    }
    setWeekData(map)
    if (vooRes.data?.price) {
      setVooPrice(vooRes.data.price)
      setVooPriceFetchedAt(vooRes.data.fetchedAt)
    }
    if (usdRes.data?.rate) setUsdRate(usdRes.data.rate)
    setLoading(false)
  }

  useEffect(() => { fetchData() }, [])

  const doneUsd = WEEKS.filter((w) => weekData[w.week]?.status === "SUDAH").reduce((s, w) => s + w.usd, 0)
  const doneIdr = doneUsd * usdRate
  const skipUsd = WEEKS.filter((w) => weekData[w.week]?.status === "SKIP").reduce((s, w) => s + w.usd, 0)
  const donePct = Math.round((doneUsd / TOTAL_USD) * 100)
  const weeksDone = WEEKS.filter((w) => weekData[w.week]?.status === "SUDAH").length
  const vooUnits = (doneUsd / vooPrice).toFixed(4)
  const remainingUsd = TOTAL_USD - doneUsd - skipUsd

  // streak: consecutive SUDAH from week 1
  let streak = 0
  for (const w of WEEKS) {
    if (weekData[w.week]?.status === "SUDAH") streak++
    else break
  }

  function openModal(weekNum: number) {
    const d = weekData[weekNum]
    setModalWeek(weekNum)
    setModalStatus(d?.status ?? "BELUM")
    setModalNotes(d?.notes ?? "")
  }

  function closeModal() {
    setModalWeek(null)
    setModalNotes("")
  }

  async function saveModal() {
    if (modalWeek === null) return
    setSaving(true)
    await fetch(`/api/challenge/${modalWeek}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: modalStatus, notes: modalNotes }),
    })
    await fetchData()
    window.dispatchEvent(new CustomEvent("networth-update"))
    setSaving(false)
    closeModal()
  }

  const modalInfo = modalWeek !== null ? WEEKS.find((w) => w.week === modalWeek) : null

  return (
    <div>
      <PageHeader
        title="52-Week VOO Challenge"
        subtitle={`${weeksDone}/52 minggu selesai · $${doneUsd} dari $${TOTAL_USD} terkumpul`}
        actions={
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#EEF0FB] text-[#2E348A]">
              <span className="text-[11px] font-medium uppercase tracking-[.06em]">VOO</span>
              <span className="num text-[13px] font-semibold">${vooPrice.toFixed(2)}</span>
              {vooPriceFetchedAt && (
                <span className="text-[10px] text-[#4F58B8] opacity-70">· live</span>
              )}
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#F4F3EE] text-[#4A463F]">
              <span className="text-[11px] font-medium uppercase tracking-[.06em]">USD</span>
              <span className="num text-[13px] font-semibold">Rp {usdRate.toLocaleString("id-ID")}</span>
            </div>
          </div>
        }
      />

      <div className="p-6 space-y-5">
        {/* Hero stats */}
        <div
          className="rounded-xl p-5"
          style={{ background: "linear-gradient(135deg, #3D45A0 0%, #4F58B8 60%, #6E75CC 100%)" }}
        >
          <p className="text-[11px] font-medium uppercase tracking-[.1em] text-[#B8BCEE] mb-3">
            52-Week VOO DCA Challenge
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <p className="num text-[26px] font-semibold text-white">{fmtUsd(doneUsd)}</p>
              <p className="text-[12px] text-[#B8BCEE] mt-0.5">USD terkumpul</p>
            </div>
            <div>
              <p className="num text-[26px] font-semibold text-white">{weeksDone}<span className="text-[16px] font-normal text-[#B8BCEE]">/52</span></p>
              <p className="text-[12px] text-[#B8BCEE] mt-0.5">Minggu selesai</p>
            </div>
            <div>
              <p className="num text-[26px] font-semibold text-white">{vooUnits}</p>
              <p className="text-[12px] text-[#B8BCEE] mt-0.5">Unit VOO</p>
            </div>
            <div>
              <p className="num text-[26px] font-semibold text-white">{fmtUsd(remainingUsd)}</p>
              <p className="text-[12px] text-[#B8BCEE] mt-0.5">Sisa target</p>
            </div>
          </div>
          {/* Progress bar */}
          <div className="mt-4">
            <div className="flex justify-between text-[12px] text-[#B8BCEE] mb-1.5">
              <span>{donePct}% selesai</span>
              <span>≈ Rp {(doneIdr / 1_000_000).toFixed(2).replace(".", ",")} jt</span>
            </div>
            <div className="h-2 rounded-full bg-[rgba(255,255,255,.2)] overflow-hidden">
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${donePct}%`, background: "rgba(255,255,255,.7)" }}
              />
            </div>
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-3 text-[12px]">
          <span className="font-medium text-[#807A6E] uppercase tracking-[.06em] text-[11px] mr-1">Legend</span>
          {[
            { label: "< $10", bg: "#F1EFE8", text: "#4A463F" },
            { label: "$10–30", bg: "#EAF1F9", text: "#2F6BA6" },
            { label: "$31–60", bg: "#D6E5F2", text: "#1E4F80" },
            { label: "> $60", bg: "#3D45A0", text: "#FFFFFF" },
          ].map((l) => (
            <span
              key={l.label}
              className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-medium"
              style={{ background: l.bg, color: l.text }}
            >
              {l.label}
            </span>
          ))}
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium bg-[#E7F3EC] text-[#1F6E42]">
            <span className="w-2 h-2 rounded-full bg-[#2E8B57]" />SUDAH
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium bg-[#FAEAE8] text-[#8E342C]">
            <span className="w-2 h-2 rounded-full bg-[#B5443B]" />SKIP
          </span>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="text-center py-16 text-[13px] text-[#807A6E]">Memuat data…</div>
        ) : (
          <div className="grid gap-2" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(100px, 1fr))" }}>
            {WEEKS.map(({ week, usd }) => {
              const status: Status = weekData[week]?.status ?? "BELUM"
              const tone = usdTone(usd)
              const overlay = statusOverlay(status)
              return (
                <button
                  key={week}
                  onClick={() => openModal(week)}
                  className="relative rounded-lg p-3 text-left transition-all hover:scale-[1.03] hover:shadow-md focus:outline-none"
                  style={{ background: tone.bg, color: tone.text }}
                >
                  <div
                    className="absolute inset-0 rounded-lg pointer-events-none"
                    style={{ background: overlay }}
                  />
                  <p className="num text-[11px] font-medium opacity-60 relative z-10">W{week}</p>
                  <p className="num text-[15px] font-semibold mt-0.5 relative z-10">{fmtUsd(usd)}</p>
                  <p className="num text-[10px] mt-0.5 relative z-10 opacity-50">
                    Rp {((usd * usdRate) / 1000).toFixed(0)}rb
                  </p>
                  <p className="text-[10px] mt-1 font-medium relative z-10 opacity-80">
                    {status === "SUDAH" ? "✓ Selesai" : status === "SKIP" ? "— Skip" : "Belum"}
                  </p>
                </button>
              )
            })}
          </div>
        )}

        {/* Insight strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-card rounded-lg border border-border p-4" style={{ boxShadow: "0 1px 2px rgba(20,18,12,.04)" }}>
            <p className="text-[11px] font-medium uppercase tracking-[.08em] text-[#807A6E] mb-1">Streak Awal</p>
            <p className="num text-[20px] font-semibold text-[#1A1815]">{streak} <span className="text-[13px] font-normal text-[#807A6E]">minggu</span></p>
          </div>
          <div className="bg-card rounded-lg border border-border p-4" style={{ boxShadow: "0 1px 2px rgba(20,18,12,.04)" }}>
            <p className="text-[11px] font-medium uppercase tracking-[.08em] text-[#807A6E] mb-1">Nilai VOO</p>
            <p className="num text-[20px] font-semibold text-[#1A1815]">
              {fmtUsd(Math.round(parseFloat(vooUnits) * vooPrice))}
            </p>
          </div>
          <div className="bg-card rounded-lg border border-border p-4" style={{ boxShadow: "0 1px 2px rgba(20,18,12,.04)" }}>
            <p className="text-[11px] font-medium uppercase tracking-[.08em] text-[#807A6E] mb-1">Total Target</p>
            <p className="num text-[20px] font-semibold text-[#1A1815]">{fmtUsd(TOTAL_USD)}</p>
          </div>
        </div>
      </div>

      {/* Modal */}
      {modalWeek !== null && modalInfo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: "rgba(0,0,0,.4)" }}
          onClick={closeModal}
        >
          <div
            className="bg-card rounded-xl shadow-2xl w-full max-w-sm p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between mb-4">
              <div>
                <p className="text-[16px] font-semibold text-[#1A1815]">Minggu {modalWeek}</p>
                <p className="num text-[22px] font-bold text-[#4F58B8] mt-0.5">{fmtUsd(modalInfo.usd)}</p>
                <p className="num text-[12px] text-[#807A6E]">
                  ≈ Rp {((modalInfo.usd * usdRate) / 1_000).toFixed(0)}rb
                </p>
              </div>
              <button onClick={closeModal} className="text-[#807A6E] hover:text-[#1A1815] p-1">
                <svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd"/>
                </svg>
              </button>
            </div>

            <p className="text-[11px] font-medium uppercase tracking-[.08em] text-[#807A6E] mb-2">Status</p>
            <div className="flex gap-2 mb-4">
              {(["BELUM", "SUDAH", "SKIP"] as Status[]).map((s) => (
                <button
                  key={s}
                  onClick={() => setModalStatus(s)}
                  className="flex-1 py-2 rounded-lg text-[12px] font-medium border transition-all"
                  style={{
                    background: modalStatus === s
                      ? s === "SUDAH" ? "#E7F3EC" : s === "SKIP" ? "#FAEAE8" : "#F4F3EE"
                      : "white",
                    color: modalStatus === s
                      ? s === "SUDAH" ? "#1F6E42" : s === "SKIP" ? "#8E342C" : "#1A1815"
                      : "#807A6E",
                    borderColor: modalStatus === s
                      ? s === "SUDAH" ? "#2E8B57" : s === "SKIP" ? "#B5443B" : "#D9D5C8"
                      : "#D9D5C8",
                  }}
                >
                  {s === "SUDAH" ? "✓ Sudah" : s === "SKIP" ? "— Skip" : "Belum"}
                </button>
              ))}
            </div>

            <p className="text-[11px] font-medium uppercase tracking-[.08em] text-[#807A6E] mb-1.5">Catatan</p>
            <textarea
              value={modalNotes}
              onChange={(e) => setModalNotes(e.target.value)}
              placeholder="Opsional…"
              rows={2}
              className="w-full px-3 py-2 text-[13px] border border-border rounded-lg bg-background outline-none resize-none focus:border-[#4F58B8] transition-colors"
            />

            <div className="flex gap-2 mt-4">
              <button
                onClick={closeModal}
                className="flex-1 py-2 rounded-lg text-[13px] font-medium border border-border text-[#4A463F] hover:bg-[#F4F3EE] transition-colors"
              >
                Batal
              </button>
              <button
                onClick={saveModal}
                disabled={saving}
                className="flex-1 py-2 rounded-lg text-[13px] font-medium bg-[#1A1815] text-white hover:bg-[#2A251F] transition-colors disabled:opacity-60"
              >
                {saving ? "Menyimpan…" : "Simpan"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
