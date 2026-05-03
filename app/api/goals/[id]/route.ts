import { NextRequest } from "next/server"
import { prisma } from "@/lib/db"

type Ctx = { params: Promise<{ id: string }> }

export async function PUT(request: NextRequest, { params }: Ctx) {
  try {
    const { id } = await params
    const body = await request.json()
    const { name, targetAmount, currentAmount, targetDate, notes } = body

    const goal = await prisma.goal.update({
      where: { id },
      data: {
        name,
        targetAmount,
        currentAmount,
        targetDate: targetDate ? new Date(targetDate) : null,
        notes,
      },
    })
    return Response.json({ data: goal, error: null })
  } catch {
    return Response.json({ data: null, error: "Gagal mengubah goal" }, { status: 500 })
  }
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  try {
    const { id } = await params
    await prisma.goal.delete({ where: { id } })
    return Response.json({ data: { id }, error: null })
  } catch {
    return Response.json({ data: null, error: "Gagal menghapus goal" }, { status: 500 })
  }
}
