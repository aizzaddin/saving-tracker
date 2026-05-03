import { NextRequest } from "next/server"
import { prisma } from "@/lib/db"

type Ctx = { params: Promise<{ id: string }> }

export async function PUT(request: NextRequest, { params }: Ctx) {
  try {
    const { id } = await params
    const body = await request.json()
    const { name, category, amount, currency, originalAmount, notes } = body

    const asset = await prisma.asset.update({
      where: { id },
      data: {
        name, category, amount, notes,
        currency: currency ?? "IDR",
        originalAmount: currency && currency !== "IDR" ? (originalAmount ?? null) : null,
      },
    })

    await prisma.assetSnapshot.create({
      data: { assetId: id, amount },
    })

    return Response.json({ data: asset, error: null })
  } catch {
    return Response.json({ data: null, error: "Gagal mengubah aset" }, { status: 500 })
  }
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  try {
    const { id } = await params
    await prisma.asset.delete({ where: { id } })
    return Response.json({ data: { id }, error: null })
  } catch {
    return Response.json({ data: null, error: "Gagal menghapus aset" }, { status: 500 })
  }
}
