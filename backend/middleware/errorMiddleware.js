export function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

export function errorMiddleware(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error?.code === "P2002") {
    return res.status(409).json({ message: "A record with that value already exists." });
  }
  if (error?.code === "P2025") {
    return res.status(404).json({ message: "The requested record was not found." });
  }
  if (error?.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Request body must contain valid JSON." });
  }
  if (error?.message === "Origin is not allowed by CORS.") {
    return res.status(403).json({ message: error.message });
  }
  const status = Number.isInteger(error?.status) && error.status >= 400 && error.status < 500
    ? error.status
    : 500;
  if (status === 500) {
    console.error("Unhandled API error:", {
      name: error?.name,
      code: error?.code,
    });
  }
  res.status(status).json({
    message: status === 500 ? "An unexpected server error occurred." : error.message,
  });
}
