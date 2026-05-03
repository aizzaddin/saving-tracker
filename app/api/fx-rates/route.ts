import { NextResponse } from "next/server"

const PAIRS: Record<string, number> = {
  USD: 16400,
  JPY: 107,
  SAR: 4370,
  SGD: 12200,
  MYR: 3700,
}

async function fetchRate(currency: string, fallback: number): Promise<number> {
  try {
    const res = await fetch(
      `https://query1.finance.yahoo.com/v8/finance/chart/${currency}IDR=X?interval=1d&range=1d`,
      {
        headers: {
          "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
          "Accept": "application/json",
        },
        next: { revalidate: 3600 },
      }
    )
    if (!res.ok) return fallback
    const json = await res.json()
    const price: number | undefined = json?.chart?.result?.[0]?.meta?.regularMarketPrice
    return typeof price === "number" && price > 0 ? price : fallback
  } catch {
    return fallback
  }
}

export async function GET() {
  const entries = await Promise.all(
    Object.entries(PAIRS).map(async ([currency, fallback]) => {
      const rate = await fetchRate(currency, fallback)
      return [currency, rate] as [string, number]
    })
  )

  return NextResponse.json({
    data: Object.fromEntries(entries),
    error: null,
    fetchedAt: new Date().toISOString(),
  })
}
