"use client"

import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Button } from "@/components/ui/button"
import { formatRupiah, formatDate } from "@/lib/utils"
import { Pencil, Trash2, Calendar, Clock } from "lucide-react"

interface Goal {
  id: string
  name: string
  targetAmount: number
  currentAmount: number
  targetDate?: string | null
  notes?: string | null
}

interface Props {
  goal: Goal
  estimate?: string | null
  onEdit: (goal: Goal) => void
  onDelete: (id: string, name: string) => void
}

export default function GoalCard({ goal, estimate, onEdit, onDelete }: Props) {
  const pct = Math.min((goal.currentAmount / goal.targetAmount) * 100, 100)
  const remaining = goal.targetAmount - goal.currentAmount
  const isCompleted = pct >= 100

  return (
    <Card>
      <CardHeader className="pb-2 flex flex-row items-start justify-between">
        <div>
          <h3 className="font-semibold text-foreground">{goal.name}</h3>
          {goal.targetDate && (
            <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
              <Calendar className="w-3 h-3" />
              Target: {formatDate(goal.targetDate)}
            </div>
          )}
        </div>
        <div className="flex gap-1">
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => onEdit(goal)}>
            <Pencil className="w-3.5 h-3.5" />
          </Button>
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => onDelete(goal.id, goal.name)}>
            <Trash2 className="w-3.5 h-3.5 text-red-500" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <Progress value={pct} className="h-2.5" />
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">
            <span className="font-semibold text-foreground">{formatRupiah(goal.currentAmount)}</span>
            {" "}/ {formatRupiah(goal.targetAmount)}
          </span>
          <span className={`font-semibold ${isCompleted ? "text-green-500" : "text-primary"}`}>
            {Math.round(pct)}%
          </span>
        </div>
        {isCompleted ? (
          <p className="text-xs text-green-500 font-medium">Target tercapai! 🎉</p>
        ) : (
          <>
            <p className="text-xs text-muted-foreground">
              Kurang {formatRupiah(remaining)} lagi
            </p>
            {estimate && (
              <div className="flex items-center gap-1 text-xs text-blue-500">
                <Clock className="w-3 h-3" />
                Estimasi tercapai: {estimate}
              </div>
            )}
          </>
        )}
        {goal.notes && (
          <p className="text-xs text-muted-foreground italic">{goal.notes}</p>
        )}
      </CardContent>
    </Card>
  )
}
