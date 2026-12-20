import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { pathToFileURL } from "node:url";

import prisma, { connectDatabase } from "./config/database.js";

import authRoutes from "./routes/authRoutes.js";
import habitRoutes from "./routes/habitRoutes.js";
import subHabitRoutes from "./routes/subHabitRoutes.js";
import completionRoutes from "./routes/completionRoutes.js";
import analyticsRoutes from "./routes/analyticsRoutes.js";
import settingsRoutes from "./routes/settingsRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";

import { errorMiddleware, notFound } from "./middleware/errorMiddleware.js";

const app = express();
const port = Number(process.env.PORT || 5000);

const productionFrontendOrigin = "https://dayflowx.vercel.app";
const productionServiceOrigin = "https://dayflow-t0pr.onrender.com";
const configuredOrigins = (process.env.FRONTEND_URL || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

function parseOrigin(value) {
  const parsed = new URL(value);
  if (
    !["http:", "https:"].includes(parsed.protocol) ||
    parsed.pathname !== "/" ||
    parsed.search ||
    parsed.hash
  ) {
    throw new Error(`Invalid frontend origin in FRONTEND_URL: ${value}`);
  }
  return parsed.origin;
}

const allowedOrigins = new Set([
  productionFrontendOrigin,
  productionServiceOrigin,
  ...(process.env.NODE_ENV === "production"
    ? []
    : ["http://localhost:5173", "http://127.0.0.1:5173"]),
  ...configuredOrigins.map(parseOrigin),
]);

// Security
app.use(helmet());

// CORS
app.use(
  cors({
    origin(origin, callback) {
      if (!origin) {
        return callback(null, false);
      }
      if (allowedOrigins.has(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Origin is not allowed by CORS."));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    optionsSuccessStatus: 204,
  }),
);

// JSON parsing
app.use(express.json({ limit: "1mb" }));

app.use((req, res, next) => {
  const timeoutMs = req.path.startsWith("/api/ai/") ? 60000 : 30000;
  res.setTimeout(timeoutMs, () => {
    if (!res.headersSent) {
      res.status(504).json({ message: "The request timed out. Please try again." });
    }
  });
  next();
});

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
app.use("/api/ai", aiRoutes);

// Error handling
app.use(notFound);
app.use(errorMiddleware);

export default app;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await connectDatabase();
    app.listen(port, () => {
      console.log(`DayFlow API listening on port ${port}`);
    });
  } catch (error) {
    console.error("Database connection failed during startup:", error.code || error.name);
    process.exitCode = 1;
  }
}
