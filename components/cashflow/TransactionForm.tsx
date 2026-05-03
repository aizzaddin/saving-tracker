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

const TYPES = [
  { value: "INCOME", label: "Pemasukan" },
  { value: "EXPENSE", label: "Pengeluaran" },
]

const INCOME_CATEGORIES = ["Gaji", "Freelance", "Investasi", "Bisnis", "Lainnya"]
const EXPENSE_CATEGORIES = [
  "Makanan", "Transportasi", "Belanja", "Kesehatan", "Hiburan",
  "Tagihan", "Pendidikan", "Lainnya",
]

interface Transaction {
  id: string
  type: string
  category: string
  amount: number
  description?: string | null
  date: string
}

interface Props {
  open: boolean
  onClose: () => void
  onSaved: () => void
  editData?: Transaction | null
}

export default function TransactionForm({ open, onClose, onSaved, editData }: Props) {
  const isEdit = !!editData

  const [form, setForm] = useState({
    type: editData?.type ?? "EXPENSE",
    category: editData?.category ?? "",
    amount: editData?.amount?.toString() ?? "",
    description: editData?.description ?? "",
    date: editData?.date ? editData.date.slice(0, 10) : new Date().toISOString().slice(0, 10),
  })
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!open) return
    setForm({
      type: editData?.type ?? "EXPENSE",
      category: editData?.category ?? "",
      amount: editData?.amount?.toString() ?? "",
      description: editData?.description ?? "",
      date: editData?.date ? editData.date.slice(0, 10) : new Date().toISOString().slice(0, 10),
    })
  }, [open, editData])

  const categories = form.type === "INCOME" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      const payload = {
        type: form.type,
        category: form.category,
        amount: parseFloat(form.amount),
        description: form.description || null,
        date: form.date,
      }
      const url = isEdit ? `/api/cashflow/${editData!.id}` : "/api/cashflow"
      const method = isEdit ? "PUT" : "POST"
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      const json = await res.json()
      if (json.error) throw new Error(json.error)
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
          <DialogTitle>{isEdit ? "Edit Transaksi" : "Tambah Transaksi"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Jenis</Label>
            <Select
              value={form.type}
              onValueChange={(v) => v && setForm({ ...form, type: v, category: "" })}
            >
              <SelectTrigger className="w-full">
                <SelectValue>
                  {TYPES.find((t) => t.value === form.type)?.label ?? "Pilih jenis"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Kategori</Label>
            <Select
              value={form.category}
              onValueChange={(v) => v && setForm({ ...form, category: v })}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Pilih kategori">
                  {form.category || "Pilih kategori"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {categories.map((c) => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Jumlah (Rp)</Label>
            <Input
              type="number"
              placeholder="0"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              required
              min={0}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Tanggal</Label>
            <Input
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label>Keterangan (opsional)</Label>
            <Textarea
              placeholder="Keterangan transaksi..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={2}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Batal</Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Menyimpan..." : "Simpan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
