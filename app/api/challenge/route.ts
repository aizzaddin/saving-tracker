import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"

export async function GET() {
  try {
    const rows = await prisma.challengeWeek.findMany({ orderBy: { weekNumber: "asc" } })
    return NextResponse.json({ data: rows, error: null })
  } catch (e: any) {
    return NextResponse.json({ data: null, error: e.message }, { status: 500 })
  }
}
