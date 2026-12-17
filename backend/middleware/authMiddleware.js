import jwt from "jsonwebtoken";
import { getJwtSecret, jwtAlgorithm, jwtConfigurationError } from "../utils/jwt.js";

export function authMiddleware(req, res, next) {
  const secret = getJwtSecret();
  if (!secret) {
    return res.status(503).json({ message: jwtConfigurationError });
  }

  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Authentication required." });
  }

  try {
    const token = header.slice(7);
    const payload = jwt.verify(token, secret, { algorithms: [jwtAlgorithm] });
    if (!payload || typeof payload !== "object" || typeof payload.sub !== "string") {
      return res.status(401).json({ message: "Invalid or expired authentication token." });
    }
    req.user = { id: payload.sub };
    return next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired authentication token." });
  }
}
