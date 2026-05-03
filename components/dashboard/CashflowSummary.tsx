"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { formatRupiah } from "@/lib/utils"
import { ArrowUpCircle, ArrowDownCircle, DollarSign } from "lucide-react"

interface Props {
  income: number
  expense: number
}

export default function CashflowSummary({ income, expense }: Props) {
  const net = income - expense

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">Ringkasan Bulan Ini</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <ArrowUpCircle className="w-4 h-4 text-green-500" />
            Pemasukan
          </div>
          <span className="font-semibold text-green-500">{formatRupiah(income)}</span>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <ArrowDownCircle className="w-4 h-4 text-red-500" />
            Pengeluaran
          </div>
          <span className="font-semibold text-red-500">{formatRupiah(expense)}</span>
        </div>
        <div className="border-t border-border pt-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-medium">
            <DollarSign className="w-4 h-4 text-blue-500" />
            Net
          </div>
          <span className={`font-bold ${net >= 0 ? "text-green-500" : "text-red-500"}`}>
            {formatRupiah(net)}
          </span>
        </div>
      </CardContent>
    </Card>
  )
}
