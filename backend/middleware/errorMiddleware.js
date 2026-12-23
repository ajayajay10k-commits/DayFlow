import { isDatabaseUnavailable } from "../config/database.js";

export function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

function redactSensitiveValues(value) {
  return value
    .replace(/((?:mysql|postgres(?:ql)?):\/\/)[^/\s@]+(?::[^/\s@]*)?@/gi, "$1[redacted]@")
    .replace(/\b(password|secret|token)\s*[=:]\s*[^,\s]+/gi, "$1=[redacted]");
}

function prismaMetadata(meta) {
  if (!meta || typeof meta !== "object" || Array.isArray(meta)) return undefined;
  const allowedKeys = new Set([
    "modelName",
    "table",
    "column",
    "constraint",
    "target",
    "cause",
    "field_name",
    "database_error",
    "database_error_code",
  ]);
  return Object.fromEntries(
    Object.entries(meta)
      .filter(([key]) => allowedKeys.has(key))
      .map(([key, value]) => [
        key,
        typeof value === "string"
          ? redactSensitiveValues(value)
          : Array.isArray(value)
            ? value.map((item) =>
                typeof item === "string" ? redactSensitiveValues(item) : item,
              )
            : typeof value === "number" || typeof value === "boolean"
              ? value
              : undefined,
      ]),
  );
}

export function errorMiddleware(error, req, res, next) {
  if (res.headersSent) return next(error);
  let status = Number.isInteger(error?.status) && error.status >= 400 && error.status < 500
    ? error.status
    : 500;
  if (isDatabaseUnavailable(error) || error?.code === "P2028") status = 503;
  else if (error?.code === "P2002") status = 409;
  else if (error?.code === "P2025") status = 404;
  else if (error?.type === "entity.parse.failed") status = 400;
  else if (error?.message === "Origin is not allowed by CORS.") status = 403;
  const metadata = prismaMetadata(error?.meta);
  const errorDetails = {
    name: error?.name,
    code: error?.code,
    clientVersion: error?.clientVersion,
    message: typeof error?.message === "string"
      ? redactSensitiveValues(error.message)
      : undefined,
    ...(metadata && Object.keys(metadata).length ? { meta: metadata } : {}),
  };
  console.error(JSON.stringify({
    level: status >= 500 ? "error" : "warn",
    event: "api_request_error",
    status,
    requestId: req.id,
    ...(error?.completionTiming ? { operation: "setCompletion", ...error.completionTiming } : {}),
    method: req.method,
    path: req.path,
    error: errorDetails,
  }));

  if (error?.code === "P2002") {
    return res.status(status).json({ message: "A record with that value already exists." });
  }
  if (error?.code === "P2025") {
    return res.status(status).json({ message: "The requested record was not found." });
  }
  if (error?.type === "entity.parse.failed") {
    return res.status(status).json({ message: "Request body must contain valid JSON." });
  }
  if (error?.message === "Origin is not allowed by CORS.") {
    return res.status(status).json({ message: error.message });
  }
  if (status === 503 && isDatabaseUnavailable(error)) {
    return res.status(503).json({ message: "The database is temporarily unavailable. Please try again shortly." });
  }
  if (error?.code === "P2028") {
    return res.status(503).json({ message: "The save could not be confirmed. Please refresh before trying again." });
  }
  res.status(status).json({
    message: status === 500 ? "An unexpected server error occurred." : error.message,
  });
}
