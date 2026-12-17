export const jwtConfigurationError =
  "Authentication is not configured with a strong JWT secret.";
export const jwtAlgorithm = "HS256";

export function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  return typeof secret === "string" &&
    secret.trim().length > 0 &&
    Buffer.byteLength(secret, "utf8") >= 32
    ? secret
    : null;
}
