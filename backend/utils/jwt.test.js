import assert from "node:assert/strict";
import { test } from "node:test";
import { getJwtSecret } from "./jwt.js";

test("JWT secret validation requires at least 32 UTF-8 bytes", () => {
  const previousSecret = process.env.JWT_SECRET;
  try {
    process.env.JWT_SECRET = "x".repeat(31);
    assert.equal(getJwtSecret(), null);

    process.env.JWT_SECRET = "x".repeat(32);
    assert.equal(getJwtSecret(), "x".repeat(32));

    process.env.JWT_SECRET = "\u00e9".repeat(16);
    assert.equal(getJwtSecret(), "\u00e9".repeat(16));
  } finally {
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  }
});
