import assert from "node:assert/strict";
import { test } from "node:test";
import { errorMiddleware } from "./errorMiddleware.js";

test("Prisma errors log table metadata safely and return a generic server error", () => {
  const originalConsoleError = console.error;
  const logs = [];
  const response = {
    statusCode: 200,
    body: null,
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
  console.error = (message) => logs.push(message);

  try {
    errorMiddleware(
      Object.assign(
        new Error("Missing table while connecting to mysql://test-user@db.example/app"),
        {
          code: "P2021",
          clientVersion: "test",
          meta: { modelName: "User", table: "User" },
        },
      ),
      { method: "POST", path: "/api/auth/login" },
      response,
      assert.fail,
    );
  } finally {
    console.error = originalConsoleError;
  }

  assert.equal(response.statusCode, 500);
  assert.deepEqual(response.body, { message: "An unexpected server error occurred." });
  assert.equal(logs.length, 1);
  const log = JSON.parse(logs[0]);
  assert.equal(log.error.code, "P2021");
  assert.equal(log.error.meta.modelName, "User");
  assert.equal(log.error.meta.table, "User");
  assert.doesNotMatch(log.error.message, /test-user/);
});
