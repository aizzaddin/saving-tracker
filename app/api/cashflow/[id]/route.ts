import { NextRequest } from "next/server"
import { prisma } from "@/lib/db"

type Ctx = { params: Promise<{ id: string }> }

export async function PUT(request: NextRequest, { params }: Ctx) {
  try {
    const { id } = await params
    const body = await request.json()
    const { type, category, amount, description, date } = body

    const transaction = await prisma.transaction.update({
      where: { id },
      data: { type, category, amount, description, date: new Date(date) },
    })
    return Response.json({ data: transaction, error: null })
  } catch {
    return Response.json({ data: null, error: "Gagal mengubah transaksi" }, { status: 500 })
  }
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  try {
    const { id } = await params
    await prisma.transaction.delete({ where: { id } })
    return Response.json({ data: { id }, error: null })
  } catch {
    return Response.json({ data: null, error: "Gagal menghapus transaksi" }, { status: 500 })
  }
}
