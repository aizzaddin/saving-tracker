"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { formatRupiah } from "@/lib/utils"
import Link from "next/link"

interface Goal {
  id: string
  name: string
  targetAmount: number
  currentAmount: number
}

interface Props {
  goals: Goal[]
}

export default function GoalProgressList({ goals }: Props) {
  const top3 = goals.slice(0, 3)

  return (
    <Card>
      <CardHeader className="pb-2 flex flex-row items-center justify-between">
        <CardTitle className="text-sm font-medium text-muted-foreground">Target Finansial</CardTitle>
        <Link href="/planning" className="text-xs text-primary hover:underline">Lihat semua</Link>
      </CardHeader>
      <CardContent className="space-y-4">
        {top3.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">Belum ada target</p>
        ) : (
          top3.map((goal) => {
            const pct = Math.min((goal.currentAmount / goal.targetAmount) * 100, 100)
            return (
              <div key={goal.id} className="space-y-1.5">
                <div className="flex justify-between text-sm">
                  <span className="font-medium text-foreground truncate">{goal.name}</span>
                  <span className="text-muted-foreground ml-2 shrink-0">{Math.round(pct)}%</span>
                </div>
                <Progress value={pct} className="h-2" />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>{formatRupiah(goal.currentAmount)}</span>
                  <span>{formatRupiah(goal.targetAmount)}</span>
                </div>
              </div>
            )
          })
        )}
      </CardContent>
    </Card>
  )
}
