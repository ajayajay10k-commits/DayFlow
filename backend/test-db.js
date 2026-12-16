import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function testDatabase() {
  try {
    console.log("Testing DayFlow database connection...");

    const result = await prisma.$queryRaw`SELECT 1`;

    console.log("================================");
    console.log("DATABASE CONNECTED SUCCESSFULLY");
    console.log("================================");
    console.log("MySQL Response:", result);
  } catch (error) {
    console.error("DATABASE CONNECTION FAILED");
    console.error(error.message);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

testDatabase();
