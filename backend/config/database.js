import { PrismaClient } from "@prisma/client";

// Set the per-instance limit through the connection URL or this environment setting.
export function databaseUrlWithPoolLimit(url, limit) {
  if (!url || !limit) return url;
  if (!/^[1-9]\d*$/.test(String(limit))) throw new Error("PRISMA_CONNECTION_LIMIT must be a positive integer.");
  const parsed = new URL(url);
  if (!parsed.searchParams.has("connection_limit")) parsed.searchParams.set("connection_limit", String(limit));
  return parsed.toString();
}

const databaseUrl = databaseUrlWithPoolLimit(process.env.DATABASE_URL, process.env.PRISMA_CONNECTION_LIMIT);
const prisma = new PrismaClient(databaseUrl ? { datasourceUrl: databaseUrl } : undefined);

export function isDatabaseUnavailable(error) {
  return ["P1001", "P1002", "P1008", "P1017", "P2024"].includes(error?.code || error?.errorCode) ||
    /engine is not yet connected/i.test(error?.message || "");
}

export async function connectDatabase(client = prisma, delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))) {
  const delays = [1000, 2000, 4000];
  for (let attempt = 0; ; attempt += 1) {
    try {
      await client.$connect();
      return;
    } catch (error) {
      if (!isDatabaseUnavailable(error) || attempt >= delays.length) throw error;
      console.warn(`Database startup retry ${attempt + 1} of ${delays.length}.`);
      await delay(delays[attempt]);
    }
  }
}

export default prisma;
