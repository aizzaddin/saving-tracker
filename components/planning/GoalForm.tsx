"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog"

interface Goal {
  id: string
  name: string
  targetAmount: number
  currentAmount: number
  targetDate?: string | null
  notes?: string | null
}

interface Props {
  open: boolean
  onClose: () => void
  onSaved: () => void
  editData?: Goal | null
}

export default function GoalForm({ open, onClose, onSaved, editData }: Props) {
  const [form, setForm] = useState({
    name: editData?.name ?? "",
    targetAmount: editData?.targetAmount?.toString() ?? "",
    currentAmount: editData?.currentAmount?.toString() ?? "0",
    targetDate: editData?.targetDate ? editData.targetDate.slice(0, 10) : "",
    notes: editData?.notes ?? "",
  })
  const [loading, setLoading] = useState(false)
  const isEdit = !!editData

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      const payload = {
        name: form.name,
        targetAmount: parseFloat(form.targetAmount),
        currentAmount: parseFloat(form.currentAmount) || 0,
        targetDate: form.targetDate || null,
        notes: form.notes || null,
      }
      const url = isEdit ? `/api/goals/${editData!.id}` : "/api/goals"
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
          <DialogTitle>{isEdit ? "Edit Target" : "Tambah Target"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Nama Target</Label>
            <Input
              placeholder="cth. Dana Darurat 6 Bulan"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label>Target Jumlah (Rp)</Label>
            <Input
              type="number"
              placeholder="0"
              value={form.targetAmount}
              onChange={(e) => setForm({ ...form, targetAmount: e.target.value })}
              required min={0}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Jumlah Saat Ini (Rp)</Label>
            <Input
              type="number"
              placeholder="0"
              value={form.currentAmount}
              onChange={(e) => setForm({ ...form, currentAmount: e.target.value })}
              min={0}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Target Tanggal (opsional)</Label>
            <Input
              type="date"
              value={form.targetDate}
              onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Catatan (opsional)</Label>
            <Textarea
              placeholder="Catatan..."
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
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
