import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"

type Ctx = { params: Promise<{ week: string }> }

export async function PUT(req: NextRequest, { params }: Ctx) {
  const { week } = await params
  const weekNumber = parseInt(week, 10)
  if (isNaN(weekNumber) || weekNumber < 1 || weekNumber > 52) {
    return NextResponse.json({ data: null, error: "Invalid week number" }, { status: 400 })
  }
  try {
    const body = await req.json()
    const { status, notes } = body
    const savedAt = status === "SUDAH" ? (body.savedAt ? new Date(body.savedAt) : new Date()) : null
    const row = await prisma.challengeWeek.upsert({
      where: { weekNumber },
      create: { weekNumber, status, savedAt, notes: notes ?? null },
      update: { status, savedAt, notes: notes ?? null },
    })
    return NextResponse.json({ data: row, error: null })
  } catch (e: any) {
    return NextResponse.json({ data: null, error: e.message }, { status: 500 })
  }
}
