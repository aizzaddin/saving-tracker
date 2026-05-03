import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"

interface TelegramUpdate {
  update_id: number
  message?: TelegramMessage
}

interface TelegramMessage {
  message_id: number
  from: { id: number; first_name: string; username?: string }
  chat: { id: number; type: string }
  text?: string
  date: number
}

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN ?? ""
const ALLOWED_CHAT_ID = parseInt(process.env.TELEGRAM_CHAT_ID ?? "0")
const WEBHOOK_SECRET = process.env.TELEGRAM_WEBHOOK_SECRET ?? ""

async function sendMessage(chatId: number, text: string) {
  if (!BOT_TOKEN) return
  await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: "Markdown" }),
  })
}

function fmt(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(amount)
}

// Parse Indonesian number format: "1.500.000" or "1500000" or "1,5jt" etc.
function parseAmount(raw: string): number {
  let s = raw.toLowerCase().trim()
  if (s.endsWith("jt") || s.endsWith("juta")) {
    const n = parseFloat(s.replace(/juta?$/i, "").replace(/\./g, "").replace(",", "."))
    return n * 1_000_000
  }
  if (s.endsWith("rb") || s.endsWith("ribu")) {
    const n = parseFloat(s.replace(/ribu?$/i, "").replace(/rb$/i, "").replace(/\./g, "").replace(",", "."))
    return n * 1_000
  }
  // Remove thousand-separator dots, convert comma decimal to dot
  s = s.replace(/\./g, "").replace(",", ".")
  return parseFloat(s)
}

const CATEGORY_MAP: Record<string, string> = {
  tabungan: "TABUNGAN",
  saham: "SAHAM",
  reksadana: "REKSA_DANA",
  "reksa dana": "REKSA_DANA",
  reksa_dana: "REKSA_DANA",
  deposito: "DEPOSITO",
  crypto: "CRYPTO",
  kripto: "CRYPTO",
  properti: "PROPERTI",
  lainnya: "LAINNYA",
  lain: "LAINNYA",
}

function parseCategory(raw: string): string | null {
  return CATEGORY_MAP[raw.toLowerCase().trim()] ?? null
}

async function handleMessage(chatId: number, text: string) {
  const trimmed = text.trim()
  const spaceIdx = trimmed.indexOf(" ")
  const command = (spaceIdx === -1 ? trimmed : trimmed.substring(0, spaceIdx)).toLowerCase()
  const rest = spaceIdx === -1 ? "" : trimmed.substring(spaceIdx + 1).trim()

  // ── /masuk <jumlah> <kategori> [deskripsi] ──────────────────────────────
  if (command === "/masuk" || command === "/income") {
    const parts = rest.split(/\s+/)
    if (parts.length < 2) {
      return sendMessage(
        chatId,
        "❌ Format: `/masuk <jumlah> <kategori> [deskripsi]`\nContoh: `/masuk 5jt gaji Gaji Mei`"
      )
    }
    const amount = parseAmount(parts[0])
    if (isNaN(amount) || amount <= 0) return sendMessage(chatId, "❌ Jumlah tidak valid.")
    const category = parts[1]
    const description = parts.slice(2).join(" ") || undefined

    await prisma.transaction.create({
      data: { type: "INCOME", category, amount, description, date: new Date() },
    })
    return sendMessage(
      chatId,
      `✅ *Pemasukan dicatat!*\n💰 ${fmt(amount)}\n📁 ${category}${description ? `\n📝 ${description}` : ""}`
    )
  }

  // ── /keluar <jumlah> <kategori> [deskripsi] ─────────────────────────────
  if (command === "/keluar" || command === "/expense") {
    const parts = rest.split(/\s+/)
    if (parts.length < 2) {
      return sendMessage(
        chatId,
        "❌ Format: `/keluar <jumlah> <kategori> [deskripsi]`\nContoh: `/keluar 150rb makan Makan siang`"
      )
    }
    const amount = parseAmount(parts[0])
    if (isNaN(amount) || amount <= 0) return sendMessage(chatId, "❌ Jumlah tidak valid.")
    const category = parts[1]
    const description = parts.slice(2).join(" ") || undefined

    await prisma.transaction.create({
      data: { type: "EXPENSE", category, amount, description, date: new Date() },
    })
    return sendMessage(
      chatId,
      `✅ *Pengeluaran dicatat!*\n💸 ${fmt(amount)}\n📁 ${category}${description ? `\n📝 ${description}` : ""}`
    )
  }

  // ── /aset <nama> <jumlah_baru> ───────────────────────────────────────────
  // Update existing asset by partial name match
  if (command === "/aset" || command === "/asset") {
    const parts = rest.split(/\s+/)
    if (parts.length < 2) {
      return sendMessage(chatId, "❌ Format: `/aset <nama> <jumlah>`\nContoh: `/aset BCA 10jt`")
    }
    const amountRaw = parts[parts.length - 1]
    const name = parts.slice(0, -1).join(" ")
    const amount = parseAmount(amountRaw)
    if (isNaN(amount) || amount < 0) return sendMessage(chatId, "❌ Jumlah tidak valid.")

    const asset = await prisma.asset.findFirst({
      where: { name: { contains: name, mode: "insensitive" } },
    })
    if (!asset) {
      return sendMessage(
        chatId,
        `❌ Aset dengan nama *"${name}"* tidak ditemukan.\n\nGunakan /daftar\\_aset untuk melihat semua aset.`
      )
    }

    const oldAmount = asset.amount
    await prisma.$transaction([
      prisma.asset.update({ where: { id: asset.id }, data: { amount } }),
      prisma.assetSnapshot.create({ data: { assetId: asset.id, amount } }),
    ])

    const diff = amount - oldAmount
    const diffStr = diff >= 0 ? `+${fmt(diff)}` : fmt(diff)
    return sendMessage(
      chatId,
      `✅ *Aset diupdate!*\n🏦 ${asset.name}\n💰 ${fmt(amount)}\n📊 Perubahan: ${diffStr}`
    )
  }

  // ── /tambah_aset <nama> <kategori> <jumlah> ─────────────────────────────
  if (command === "/tambah_aset" || command === "/add_asset") {
    const parts = rest.split(/\s+/)
    if (parts.length < 3) {
      return sendMessage(
        chatId,
        "❌ Format: `/tambah_aset <nama> <kategori> <jumlah>`\n\n" +
          "Kategori: tabungan, saham, reksadana, deposito, crypto, properti, lainnya\n\n" +
          "Contoh: `/tambah_aset Tabungan\\_BNI tabungan 5jt`"
      )
    }
    const amountRaw = parts[parts.length - 1]
    const categoryRaw = parts[parts.length - 2]
    const name = parts.slice(0, -2).join(" ").replace(/_/g, " ")
    const amount = parseAmount(amountRaw)
    if (isNaN(amount) || amount < 0) return sendMessage(chatId, "❌ Jumlah tidak valid.")
    const category = parseCategory(categoryRaw)
    if (!category) {
      return sendMessage(
        chatId,
        `❌ Kategori *"${categoryRaw}"* tidak valid.\n\nPilih: tabungan, saham, reksadana, deposito, crypto, properti, lainnya`
      )
    }

    const asset = await prisma.asset.create({
      data: { name, category: category as any, amount },
    })
    await prisma.assetSnapshot.create({ data: { assetId: asset.id, amount } })

    return sendMessage(
      chatId,
      `✅ *Aset ditambahkan!*\n🏦 ${name}\n📁 ${category}\n💰 ${fmt(amount)}`
    )
  }

  // ── /daftar_aset ─────────────────────────────────────────────────────────
  if (command === "/daftar_aset" || command === "/assets") {
    const assets = await prisma.asset.findMany({ orderBy: { category: "asc" } })
    if (assets.length === 0) return sendMessage(chatId, "Belum ada aset yang dicatat.")

    const lines = assets.map((a) => `• *${a.name}* (${a.category}): ${fmt(a.amount)}`)
    const total = assets.reduce((s, a) => s + a.amount, 0)
    return sendMessage(chatId, `📋 *Daftar Aset:*\n${lines.join("\n")}\n\n💼 *Total: ${fmt(total)}*`)
  }

  // ── /saldo ────────────────────────────────────────────────────────────────
  if (command === "/saldo" || command === "/balance") {
    const [assets, transactions] = await Promise.all([
      prisma.asset.findMany(),
      prisma.transaction.findMany({
        where: {
          date: { gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1) },
        },
      }),
    ])

    const netWorth = assets.reduce((s, a) => s + a.amount, 0)
    const income = transactions.filter((t) => t.type === "INCOME").reduce((s, t) => s + t.amount, 0)
    const expense = transactions.filter((t) => t.type === "EXPENSE").reduce((s, t) => s + t.amount, 0)

    return sendMessage(
      chatId,
      `💼 *Net Worth: ${fmt(netWorth)}*\n\n📅 *Bulan ini:*\n` +
        `✅ Pemasukan: ${fmt(income)}\n` +
        `❌ Pengeluaran: ${fmt(expense)}\n` +
        `📊 Net: ${fmt(income - expense)}`
    )
  }

  // ── /help / /start ────────────────────────────────────────────────────────
  if (command === "/help" || command === "/start") {
    return sendMessage(
      chatId,
      `📖 *Savings Tracker Bot*\n\n` +
        `💰 *Cashflow:*\n` +
        `\`/masuk <jumlah> <kategori> [deskripsi]\`\n` +
        `\`/keluar <jumlah> <kategori> [deskripsi]\`\n\n` +
        `🏦 *Aset:*\n` +
        `\`/aset <nama> <jumlah_baru>\`\n` +
        `\`/tambah\\_aset <nama> <kategori> <jumlah>\`\n` +
        `\`/daftar\\_aset\`\n\n` +
        `📊 *Info:*\n` +
        `\`/saldo\`\n\n` +
        `*Format jumlah:* \`5jt\` = 5.000.000 · \`150rb\` = 150.000\n\n` +
        `*Kategori aset:* tabungan · saham · reksadana · deposito · crypto · properti · lainnya`
    )
  }

  return sendMessage(chatId, `Perintah tidak dikenal. Ketik /help untuk daftar perintah.`)
}

export async function POST(req: NextRequest) {
  if (WEBHOOK_SECRET) {
    const secret = req.headers.get("x-telegram-bot-api-secret-token")
    if (secret !== WEBHOOK_SECRET) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
  }

  const update: TelegramUpdate = await req.json()
  const message = update.message
  if (!message?.text) return NextResponse.json({ ok: true })

  const chatId = message.chat.id
  if (ALLOWED_CHAT_ID && chatId !== ALLOWED_CHAT_ID) {
    await sendMessage(chatId, "⛔ Akses ditolak.")
    return NextResponse.json({ ok: true })
  }

  try {
    await handleMessage(chatId, message.text)
  } catch (err) {
    console.error("[telegram-bot]", err)
    await sendMessage(chatId, "❌ Terjadi kesalahan. Silakan coba lagi.")
  }

  return NextResponse.json({ ok: true })
}
