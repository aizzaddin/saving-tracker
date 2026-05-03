import { NextResponse } from "next/server"

const FALLBACK_PRICE = 530

export async function GET() {
  try {
    const res = await fetch(
      "https://query1.finance.yahoo.com/v8/finance/chart/VOO?interval=1d&range=1d",
      {
        headers: {
          "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
          "Accept": "application/json",
        },
        next: { revalidate: 86400 }, // cache for 24 hours server-side
      }
    )

    if (!res.ok) throw new Error(`Yahoo returned ${res.status}`)

    const json = await res.json()
    const meta = json?.chart?.result?.[0]?.meta
    const price: number | undefined = meta?.regularMarketPrice

    if (!price || typeof price !== "number") throw new Error("No price in response")

    return NextResponse.json({
      data: { price, currency: meta?.currency ?? "USD", fetchedAt: new Date().toISOString() },
      error: null,
    })
  } catch (e: any) {
    return NextResponse.json({
      data: { price: FALLBACK_PRICE, currency: "USD", fetchedAt: null },
      error: e.message,
    })
  }
}
