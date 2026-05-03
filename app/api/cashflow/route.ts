import { NextRequest } from "next/server"
import { prisma } from "@/lib/db"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const month = searchParams.get("month")
    const category = searchParams.get("category")
    const type = searchParams.get("type")

    const where: any = {}
    if (type) where.type = type
    if (category) where.category = category
    if (month) {
      const start = new Date(month + "-01")
      const end = new Date(start)
      end.setMonth(end.getMonth() + 1)
      where.date = { gte: start, lt: end }
    }

    const transactions = await prisma.transaction.findMany({
      where,
      orderBy: { date: "desc" },
    })
    return Response.json({ data: transactions, error: null })
  } catch {
    return Response.json({ data: null, error: "Gagal mengambil data transaksi" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { type, category, amount, description, date } = body

    const transaction = await prisma.transaction.create({
      data: { type, category, amount, description, date: new Date(date) },
    })
    return Response.json({ data: transaction, error: null }, { status: 201 })
  } catch {
    return Response.json({ data: null, error: "Gagal menambah transaksi" }, { status: 500 })
  }
}
