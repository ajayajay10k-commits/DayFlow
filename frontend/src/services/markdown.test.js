import assert from "node:assert/strict";
import test from "node:test";
import { parseInlineMarkdown, parseMarkdown } from "./markdown.js";

test("parses headings, bullets, ordered lists, bold text, and tables", () => {
  const blocks = parseMarkdown([
    "## Morning plan",
    "",
    "- **Start small**",
    "- Drink water",
    "",
    "1. Prepare clothes",
    "2. Begin for five minutes",
    "",
    "| Habit | Time |",
    "| --- | --- |",
    "| Walk | 10 min |",
  ].join("\n"));

  assert.deepEqual(blocks[0], { type: "heading", level: 2, text: "Morning plan" });
  assert.deepEqual(blocks[1], {
    type: "list",
    ordered: false,
    items: ["**Start small**", "Drink water"],
  });
  assert.deepEqual(blocks[2], {
    type: "list",
    ordered: true,
    items: ["Prepare clothes", "Begin for five minutes"],
  });
  assert.deepEqual(blocks[3], {
    type: "table",
    header: ["Habit", "Time"],
    rows: [["Walk", "10 min"]],
  });
});

test("parses bold inline spans", () => {
  assert.deepEqual(parseInlineMarkdown("Use **short** steps."), [
    { type: "text", text: "Use " },
    { type: "bold", text: "short" },
    { type: "text", text: " steps." },
  ]);
});
