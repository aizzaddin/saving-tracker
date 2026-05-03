"use client"

import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { formatRupiah, formatDate } from "@/lib/utils"

interface Snapshot {
  id: string
  amount: number
  recordedAt: string
}

interface Props {
  snapshots: Snapshot[]
  assetName: string
}

export default function AssetHistoryChart({ snapshots, assetName }: Props) {
  const data = snapshots.map((s) => ({
    date: formatDate(s.recordedAt),
    amount: s.amount,
  }))

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          Riwayat: {assetName}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {data.length < 2 ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            Butuh minimal 2 data untuk menampilkan grafik
          </p>
        ) : (
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tickFormatter={(v) => `${(v / 1_000_000).toFixed(0)}jt`} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v) => typeof v === "number" ? formatRupiah(v) : v} />
              <Line type="monotone" dataKey="amount" stroke="#22c55e" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  )
}
