import { PrismaClient } from "@prisma/client";

const client = new PrismaClient();

const prisma = client.$extends({
  query: {
    $allModels: {
      async $allOperations({ args, query }) {
        try {
          return await query(args);
        } catch (error) {
          if (error?.code !== "P1017") throw error;
          await client.$disconnect();
          await client.$connect();
          return query(args);
        }
      },
    },
  },
});

export default prisma;
