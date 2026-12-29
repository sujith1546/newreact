import "dotenv/config";

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const FALLBACK_MODELS = ["openai/gpt-oss-20b", "openai/gpt-oss-120b", "qwen/qwen3.8-27b"];

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.GROQ_API_KEY || process.env.VITE_GROQ_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: "Server GROQ_API_KEY is not configured.",
      code: "NO_KEY",
    });
  }

  try {
    const {
      systemPrompt = "You are an elite tech portfolio copywriter. Output ONLY the requested text — no quotes, no filler, no markdown wrappers.",
      prompt = "",
      maxTokens = 320,
      temperature = 0.35,
      model,
    } = req.body || {};

    if (!String(prompt).trim()) {
      return res.status(400).json({ error: "Prompt is required." });
    }

    const candidates = model ? [model, ...FALLBACK_MODELS.filter((m) => m !== model)] : FALLBACK_MODELS;
    let lastError = "Groq request failed.";
    let lastStatus = 502;

    for (const candidate of candidates) {
      const payload = {
        model: candidate,
        temperature: Math.min(1, Math.max(0, Number(temperature) || 0.35)),
        // Reasoning models (gpt-oss-*) share max_tokens between reasoning and final text,
        // so keep a safe floor to prevent empty responses.
        max_tokens: Math.min(900, Math.max(450, Number(maxTokens) || 450)),
        messages: [
          { role: "system", content: String(systemPrompt).slice(0, 1200) },
          { role: "user", content: String(prompt).slice(0, 3000) },
        ],
      };
      if (/^openai\/gpt-oss-/i.test(candidate)) {
        payload.reasoning_effort = "low";
      }

      const upstream = await fetch(GROQ_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await upstream.json().catch(() => ({}));
      if (upstream.ok) {
        const text = data?.choices?.[0]?.message?.content?.trim() || "";
        if (!text && candidate !== candidates[candidates.length - 1]) {
          lastError = `Model ${candidate} returned empty content.`;
          continue;
        }
        return res.status(200).json({ text, model: candidate, usage: data?.usage || null });
      }
      lastStatus = upstream.status;
      lastError = data?.error?.message || lastError;
      if (upstream.status !== 404 && upstream.status !== 400) break;
    }

    return res.status(lastStatus).json({ error: lastError });
  } catch (err) {
    return res.status(500).json({ error: err?.message || "Internal AI error" });
  }
}
