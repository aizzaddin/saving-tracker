import { NextRequest } from "next/server"
import { prisma } from "@/lib/db"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const category = searchParams.get("category")

    const assets = await prisma.asset.findMany({
      where: category ? { category: category as any } : undefined,
      include: { snapshots: { orderBy: { recordedAt: "asc" } } },
      orderBy: { createdAt: "desc" },
    })
    return Response.json({ data: assets, error: null })
  } catch {
    return Response.json({ data: null, error: "Gagal mengambil data aset" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, category, amount, currency, originalAmount, notes } = body
    console.log("[POST /api/assets] body:", { name, category, amount, currency, originalAmount, notes })

    const asset = await prisma.asset.create({
      data: {
        name, category, amount, notes,
        currency: currency ?? "IDR",
        originalAmount: currency && currency !== "IDR" ? (originalAmount ?? null) : null,
      },
    })

    await prisma.assetSnapshot.create({
      data: { assetId: asset.id, amount },
    })

    return Response.json({ data: asset, error: null }, { status: 201 })
  } catch (e: any) {
    console.error("[POST /api/assets]", e?.message, e)
    return Response.json({ data: null, error: e?.message ?? "Gagal menambah aset" }, { status: 500 })
  }
}
