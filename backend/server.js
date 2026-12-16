import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { pathToFileURL } from "node:url";

import prisma from "./config/database.js";

import authRoutes from "./routes/authRoutes.js";
import habitRoutes from "./routes/habitRoutes.js";
import subHabitRoutes from "./routes/subHabitRoutes.js";
import completionRoutes from "./routes/completionRoutes.js";
import analyticsRoutes from "./routes/analyticsRoutes.js";
import settingsRoutes from "./routes/settingsRoutes.js";

import { errorMiddleware, notFound } from "./middleware/errorMiddleware.js";

const app = express();
const port = Number(process.env.PORT || 5000);

const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

// Security
app.use(helmet());

// CORS
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Origin is not allowed by CORS."));
    },
  }),
);

// JSON parsing
app.use(express.json({ limit: "1mb" }));

// Health check: Express + MySQL
app.get("/api/health", async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.status(200).json({
      status: "ok",
      service: "DayFlow API",
      database: "connected",
    });
  } catch (error) {
    console.error("Database health check failed:", error.code || "unknown database error");

    res.status(503).json({
      status: "error",
      service: "DayFlow API",
      database: "disconnected",
    });
  }
});

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/habits", habitRoutes);
app.use("/api", subHabitRoutes);
app.use("/api/completions", completionRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/settings", settingsRoutes);

// Error handling
app.use(notFound);
app.use(errorMiddleware);

export default app;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  app.listen(port, () => {
    console.log(`DayFlow API listening on port ${port}`);
  });
}
