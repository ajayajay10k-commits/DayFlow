const limits = new Map();
const windowMs = 60 * 60 * 1000;
const maxRequests = Number(process.env.GEMINI_RATE_LIMIT || 10);
const requestTimeoutMs = Number(process.env.GEMINI_TIMEOUT_MS || 15000);

function isRateLimited(userId) {
  const now = Date.now();
  for (const [id, entry] of limits) {
    if (now - entry.startedAt >= windowMs) limits.delete(id);
  }
  const entry = limits.get(userId);
  if (!entry || now - entry.startedAt >= windowMs) {
    limits.set(userId, { startedAt: now, count: 1 });
    return false;
  }
  entry.count += 1;
  return entry.count > maxRequests;
}

export async function chat(req, res, next) {
  try {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      return res.status(503).json({ message: "The AI coach is not configured." });
    }
    if (isRateLimited(req.user.id)) {
      return res.status(429).json({ message: "AI usage limit reached. Please try again later." });
    }
    const prompt = typeof req.body?.prompt === "string" ? req.body.prompt.trim() : "";
    if (!prompt || prompt.length > 2000) {
      return res.status(400).json({ message: "prompt must contain 1 to 2000 characters." });
    }
    const habits = Array.isArray(req.body?.habits) ? req.body.habits.slice(0, 30) : [];
    const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), requestTimeoutMs);
    let response;
    try {
      response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: {
            parts: [{
              text: [
                "You are DayFlow's supportive habit coach.",
                "Use concise, structured Markdown by default.",
                "Use clear headings for distinct sections.",
                "Use short, simple sentences.",
                "For normal answers, use 3-7 bullet points.",
                "Avoid unnecessary introductions and conclusions.",
                "Use numbered lists for step-by-step instructions.",
                "Use tables only when comparing multiple items.",
                "Use emojis moderately where appropriate.",
                "Give practical, actionable recommendations.",
                "Do not repeat information.",
                "For simple questions, answer in 1-3 sentences or a few bullets.",
                "Provide detailed answers only when the user explicitly requests detail.",
                "Never claim to perform account actions.",
              ].join("\n"),
            }],
          },
          contents: [{
            role: "user",
            parts: [{
              text: `Current habits (JSON): ${JSON.stringify(habits)}\n\nUser request: ${prompt}`,
            }],
          }],
          generationConfig: { temperature: 0.5, maxOutputTokens: 350 },
        }),
      },
      );
    } finally {
      clearTimeout(timeout);
    }
    const data = await response.json();
    if (!response.ok) {
      console.error("Gemini request failed:", data?.error?.message || response.status);
      return res.status(502).json({ message: "The AI coach could not complete that request." });
    }
    const reply = data?.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("").trim();
    if (!reply) {
      return res.status(502).json({ message: "The AI coach returned an empty response." });
    }
    res.json({ reply });
  } catch (error) {
    if (error.name === "AbortError") {
      return res.status(504).json({ message: "The AI coach timed out. Please try again." });
    }
    next(error);
  }
}
