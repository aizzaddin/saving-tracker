"use client"

import { useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { formatRupiah, formatDate } from "@/lib/utils"
import { Pencil, Trash2 } from "lucide-react"
import TransactionForm from "./TransactionForm"

interface Transaction {
  id: string
  type: string
  category: string
  amount: number
  description?: string | null
  date: string
}

interface Props {
  transactions: Transaction[]
  onRefresh: () => void
}

export default function TransactionList({ transactions, onRefresh }: Props) {
  const [editTarget, setEditTarget] = useState<Transaction | null>(null)

  async function handleDelete(id: string) {
    if (!confirm("Hapus transaksi ini?")) return
    const res = await fetch(`/api/cashflow/${id}`, { method: "DELETE" })
    const json = await res.json()
    if (json.error) { alert(json.error); return }
    onRefresh()
  }

  if (transactions.length === 0) {
    return (
      <div className="text-center text-muted-foreground py-12 text-sm">
        Belum ada transaksi di periode ini
      </div>
    )
  }

  return (
    <>
      <div className="space-y-2">
        {transactions.map((t) => (
          <div
            key={t.id}
            className="flex items-center justify-between p-3 rounded-lg border border-border bg-card hover:bg-accent/50 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-2 h-2 rounded-full shrink-0 ${t.type === "INCOME" ? "bg-green-500" : "bg-red-500"}`}
              />
              <div className="min-w-0">
                <p className="font-medium text-sm text-foreground truncate">{t.category}</p>
                {t.description && (
                  <p className="text-xs text-muted-foreground truncate">{t.description}</p>
                )}
                <p className="text-xs text-muted-foreground">{formatDate(t.date)}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className={`font-semibold text-sm ${t.type === "INCOME" ? "text-green-500" : "text-red-500"}`}>
                {t.type === "INCOME" ? "+" : "-"}{formatRupiah(t.amount)}
              </span>
              <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setEditTarget(t)}>
                <Pencil className="w-3.5 h-3.5" />
              </Button>
              <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleDelete(t.id)}>
                <Trash2 className="w-3.5 h-3.5 text-red-500" />
              </Button>
            </div>
          </div>
        ))}
      </div>

      {editTarget && (
        <TransactionForm
          open={!!editTarget}
          onClose={() => setEditTarget(null)}
          onSaved={onRefresh}
          editData={editTarget}
        />
      )}
    </>
  )
}
