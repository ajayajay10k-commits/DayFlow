import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { pathToFileURL } from "node:url";

import prisma, { isDatabaseUnavailable } from "./config/database.js";
import { createDatabaseReadiness } from "./services/databaseReadiness.js";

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
<<<<<<< HEAD
const readiness=createDatabaseReadiness({
  probe:async()=>{await prisma.$connect();await prisma.$queryRaw`SELECT 1`;},
  isTransient:isDatabaseUnavailable,
  log:event=>console.log(JSON.stringify(event)),
=======
const readiness = createDatabaseReadiness({
  probe: async () => { await prisma.$connect(); await prisma.$queryRaw`SELECT 1`; },
  isTransient: isDatabaseUnavailable,
  log: event => console.log(JSON.stringify(event)),
>>>>>>> 5a0bbe9ff8e776d157a1c8fca5c8558316772835
});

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

<<<<<<< HEAD
// Health check: Express + MySQL
app.get("/api/health/live",(req,res)=>res.json({status:"ok",service:"DayFlow API"}));
app.get("/api/health", async (req, res) => {
  if(app.locals.readinessEnabled) {
    const {state,lastCheckedAt}=readiness.snapshot();
    if(state!=="ready")res.set("Retry-After","3");
    return res.status(state==="ready"?200:503).json({
      status:state==="ready"?"ok":"error",service:"DayFlow API",
      database:state==="ready"?"connected":state, lastCheckedAt,
    });
  }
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
=======
// Start accepting connections before waiting for the database.
app.get("/api/health/live", (req,res) => res.json({ status: "ok" }));
app.get("/api/health", async (req,res,next) => {
  if (app.locals.readinessEnabled) {
    const { state } = readiness.snapshot();
    return res.status(state === "ready" ? 200 : 503).json({ status: state });
>>>>>>> 5a0bbe9ff8e776d157a1c8fca5c8558316772835
  }
  try { await prisma.$queryRaw`SELECT 1`; return res.json({ status: "ok" }); }
  catch (error) { return next(error); }
});
app.use("/api", (req,res,next) => {
  if (!app.locals.readinessEnabled || readiness.snapshot().state === "ready") return next();
  return res.set("Retry-After","3").status(503).json({ message: "The database is starting or temporarily unavailable. Please try again shortly." });
});

// Requests that depend on the database can retry once it is ready.
app.use("/api",(req,res,next)=>{
  if(!app.locals.readinessEnabled||readiness.snapshot().state==="ready")return next();
  return res.set("Retry-After","3").status(503).json({
    message:"The database is starting or temporarily unavailable. Please try again shortly.",
  });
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
<<<<<<< HEAD
app.use((error,req,res,next)=>{
  if(app.locals.readinessEnabled&&isDatabaseUnavailable(error))readiness.markUnavailable();
  next(error);
});
=======
app.use((error,req,res,next) => { if (app.locals.readinessEnabled && isDatabaseUnavailable(error)) readiness.markUnavailable(); next(error); });
>>>>>>> 5a0bbe9ff8e776d157a1c8fca5c8558316772835
app.use(errorMiddleware);

export default app;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
<<<<<<< HEAD
  app.locals.readinessEnabled=true;
  const server=app.listen(port,()=>{
    console.log(`DayFlow API listening on port ${server.address().port}`);
    void readiness.start();
  });
  let closing=false;
  const shutdown=()=>{
    if(closing)return;
    closing=true;readiness.stop();
    const deadline=setTimeout(()=>process.exit(1),10000);
    deadline.unref();
    server.close(async()=>{
      try {await prisma.$disconnect();} finally {clearTimeout(deadline);}
    });
    server.closeIdleConnections?.();
  };
  process.once("SIGTERM",shutdown);
  process.once("SIGINT",shutdown);
=======
  app.locals.readinessEnabled = true;
  const server = app.listen(port, () => {
    console.log("DayFlow API listening on port " + server.address().port);
    void readiness.start();
  });
  let closing = false;
  const shutdown = () => {
    if (closing) return;
    closing = true;
    readiness.stop();
    const deadline = setTimeout(() => process.exit(1), 10000);
    deadline.unref();
    server.close(async () => {
      try { await prisma.$disconnect(); } finally { clearTimeout(deadline); }
    });
    server.closeIdleConnections?.();
  };
  process.once("SIGTERM", shutdown);
  process.once("SIGINT", shutdown);
>>>>>>> 5a0bbe9ff8e776d157a1c8fca5c8558316772835
}
