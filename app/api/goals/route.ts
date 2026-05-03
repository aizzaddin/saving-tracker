import { NextRequest } from "next/server"
import { prisma } from "@/lib/db"

export async function GET() {
  try {
    const goals = await prisma.goal.findMany({ orderBy: { createdAt: "desc" } })
    return Response.json({ data: goals, error: null })
  } catch {
    return Response.json({ data: null, error: "Gagal mengambil data goal" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, targetAmount, currentAmount, targetDate, notes } = body

    const goal = await prisma.goal.create({
      data: {
        name,
        targetAmount,
        currentAmount: currentAmount ?? 0,
        targetDate: targetDate ? new Date(targetDate) : null,
        notes,
      },
    })
    return Response.json({ data: goal, error: null }, { status: 201 })
  } catch {
    return Response.json({ data: null, error: "Gagal menambah goal" }, { status: 500 })
  }
}
