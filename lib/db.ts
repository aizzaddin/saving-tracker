import { PrismaClient } from "./generated/prisma/client"
import { PrismaPg } from "@prisma/adapter-pg"

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient }

function getSchema(url: string) {
  const match = url.match(/[?&]schema=([^&]+)/)
  return match?.[1] ?? "public"
}

function createPrismaClient() {
  const url = process.env.DATABASE_URL!
  const schema = getSchema(url)
  const adapter = new PrismaPg(
    { connectionString: url, options: `-c search_path=${schema}` },
    { schema }
  )
  return new PrismaClient({ adapter })
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient()

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma
