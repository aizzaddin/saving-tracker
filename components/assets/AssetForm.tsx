"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog"
import { formatRupiah } from "@/lib/utils"

const CATEGORIES = [
  { value: "TABUNGAN", label: "Tabungan" },
  { value: "SAHAM", label: "Saham" },
  { value: "REKSA_DANA", label: "Reksa Dana" },
  { value: "DEPOSITO", label: "Deposito" },
  { value: "CRYPTO", label: "Crypto" },
  { value: "PROPERTI", label: "Properti" },
  { value: "LAINNYA", label: "Lainnya" },
]

const CURRENCIES = [
  { value: "IDR", label: "IDR – Rupiah", symbol: "Rp" },
  { value: "USD", label: "USD – Dolar AS", symbol: "$" },
  { value: "JPY", label: "JPY – Yen Jepang", symbol: "¥" },
  { value: "SAR", label: "SAR – Riyal Saudi", symbol: "SAR" },
  { value: "SGD", label: "SGD – Dolar Singapura", symbol: "S$" },
  { value: "MYR", label: "MYR – Ringgit Malaysia", symbol: "RM" },
]

interface Asset {
  id: string
  name: string
  category: string
  amount: number
  currency?: string
  originalAmount?: number | null
  notes?: string | null
}

interface Props {
  open: boolean
  onClose: () => void
  onSaved: () => void
  editData?: Asset | null
}

export default function AssetForm({ open, onClose, onSaved, editData }: Props) {
  const isEdit = !!editData
  const initCurrency = editData?.currency ?? "IDR"
  const initAmount = initCurrency !== "IDR" && editData?.originalAmount != null
    ? editData.originalAmount.toString()
    : editData?.amount?.toString() ?? ""

  const [form, setForm] = useState({
    name: editData?.name ?? "",
    category: editData?.category ?? "",
    amount: initAmount,
    currency: initCurrency,
    notes: editData?.notes ?? "",
  })
  const [fxRates, setFxRates] = useState<Record<string, number>>({})
  const [fxLoading, setFxLoading] = useState(false)
  const [loading, setLoading] = useState(false)

  // Reset form every time the dialog opens
  useEffect(() => {
    if (!open) return
    const cur = editData?.currency ?? "IDR"
    const amt = cur !== "IDR" && editData?.originalAmount != null
      ? editData.originalAmount.toString()
      : editData?.amount?.toString() ?? ""
    setForm({
      name: editData?.name ?? "",
      category: editData?.category ?? "",
      amount: amt,
      currency: cur,
      notes: editData?.notes ?? "",
    })
  }, [open, editData])

  // Fetch FX rates when the form opens
  useEffect(() => {
    if (!open) return
    setFxLoading(true)
    fetch("/api/fx-rates")
      .then((r) => r.json())
      .then((j) => { if (j.data) setFxRates(j.data) })
      .catch(() => {})
      .finally(() => setFxLoading(false))
  }, [open])

  const currencySymbol = CURRENCIES.find((c) => c.value === form.currency)?.symbol ?? "Rp"
  const isForeign = form.currency !== "IDR"
  const rate = fxRates[form.currency] ?? 0
  const parsedAmount = parseFloat(form.amount) || 0
  const idrEquivalent = isForeign ? Math.round(parsedAmount * rate) : parsedAmount

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (isForeign && !rate) {
      alert("Rate belum tersedia, coba lagi sebentar.")
      return
    }
    setLoading(true)
    try {
      const payload = {
        name: form.name,
        category: form.category,
        amount: idrEquivalent,
        currency: form.currency,
        originalAmount: isForeign ? parsedAmount : null,
        notes: form.notes || null,
      }
      const url = isEdit ? `/api/assets/${editData!.id}` : "/api/assets"
      const method = isEdit ? "PUT" : "POST"
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      const json = await res.json()
      if (json.error) throw new Error(json.error)
      window.dispatchEvent(new CustomEvent("networth-update"))
      onSaved()
      onClose()
    } catch (err: any) {
      alert(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Aset" : "Tambah Aset"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Nama Aset</Label>
            <Input
              placeholder="cth. BCA Tabungan"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label>Kategori</Label>
            <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v ?? "" })} required>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Pilih kategori">
                  {CATEGORIES.find((c) => c.value === form.category)?.label ?? "Pilih kategori"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((c) => (
                  <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Mata Uang</Label>
            <Select value={form.currency} onValueChange={(v) => v && setForm({ ...form, currency: v, amount: "" })}>
              <SelectTrigger className="w-full">
                <SelectValue>
                  {CURRENCIES.find((c) => c.value === form.currency)?.label ?? "Pilih mata uang"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {CURRENCIES.map((c) => (
                  <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Jumlah ({form.currency})</Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[13px] text-[#807A6E] select-none">
                {currencySymbol}
              </span>
              <Input
                type="number"
                placeholder="0"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                required
                min={0}
                step="any"
                className="pl-8"
            />
            </div>
            {isForeign && parsedAmount > 0 && (
              <p className="text-[12px] text-[#807A6E]">
                {fxLoading
                  ? "Memuat kurs…"
                  : rate
                    ? `≈ ${formatRupiah(idrEquivalent)} · kurs ${formatRupiah(Math.round(rate))}/${form.currency}`
                    : "Kurs tidak tersedia"}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label>Catatan (opsional)</Label>
            <Textarea
              placeholder="Catatan tambahan..."
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              rows={2}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Batal</Button>
            <Button type="submit" disabled={loading || (isForeign && fxLoading)}>
              {loading ? "Menyimpan..." : "Simpan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
