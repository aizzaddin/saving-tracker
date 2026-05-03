"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { formatRupiah } from "@/lib/utils"
import { TrendingUp } from "lucide-react"

interface Props {
  totalAssets: number
}

export default function NetWorthCard({ totalAssets }: Props) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">Total Kekayaan Bersih</CardTitle>
        <TrendingUp className="w-4 h-4 text-green-500" />
      </CardHeader>
      <CardContent>
        <p className="text-2xl font-bold text-foreground">{formatRupiah(totalAssets)}</p>
        <p className="text-xs text-muted-foreground mt-1">Total semua aset saat ini</p>
      </CardContent>
    </Card>
  )
}
