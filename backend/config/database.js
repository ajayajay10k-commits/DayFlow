import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export function isDatabaseUnavailable(error) {
  return ["P1001", "P1002", "P1008", "P1017", "P2024"].includes(error?.code) ||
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
