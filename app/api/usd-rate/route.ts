import { NextResponse } from "next/server"

const FALLBACK_RATE = 16400

export async function GET() {
  try {
    const res = await fetch(
      "https://query1.finance.yahoo.com/v8/finance/chart/USDIDR=X?interval=1d&range=1d",
      {
        headers: {
          "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
          "Accept": "application/json",
        },
        next: { revalidate: 3600 }, // cache 1 hour
      }
    )

    if (!res.ok) throw new Error(`Yahoo returned ${res.status}`)

    const json = await res.json()
    const meta = json?.chart?.result?.[0]?.meta
    const rate: number | undefined = meta?.regularMarketPrice

    if (!rate || typeof rate !== "number") throw new Error("No rate in response")

    return NextResponse.json({
      data: { rate, fetchedAt: new Date().toISOString() },
      error: null,
    })
  } catch (e: any) {
    return NextResponse.json({
      data: { rate: FALLBACK_RATE, fetchedAt: null },
      error: e.message,
    })
  }
}
