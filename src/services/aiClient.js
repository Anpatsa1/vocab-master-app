import ai1SystemPrompt from "../prompts/ai1-system.txt?raw";
import {
  checkRateLimit,
  fetchOllamaWithRetry,
  logAiCall,
  validateInputLength,
  wrapPromptData,
} from "./aiHardening.js";

const OLLAMA_URL = import.meta.env.VITE_OLLAMA_URL || "http://127.0.0.1:11434";
const OLLAMA_MODEL = import.meta.env.VITE_OLLAMA_MODEL || "llama3.2";

export async function generateWordCard(word) {
  const cleanWord = validateInputLength(word, 100);
  checkRateLimit();

  const startedAt = performance.now();

  try {
    const response = await fetchOllamaWithRetry(`${OLLAMA_URL}/api/chat`, {
      model: OLLAMA_MODEL,
      stream: false,
      format: "json",
      messages: [
        { role: "system", content: ai1SystemPrompt },
        { role: "user", content: wrapPromptData("user_text", cleanWord) },
      ],
      options: {
        temperature: 0.2,
        num_predict: 500,
      },
    });

    const data = await response.json();
    const ms = performance.now() - startedAt;

    logAiCall({
      feature: "ai-1",
      ms,
      inputTokens: data.prompt_eval_count,
      outputTokens: data.eval_count,
      ok: true,
    });

    const content = data.message?.content ?? "{}";
    let parsed;
    try {
      parsed = JSON.parse(content);
    } catch {
      throw new Error("Модель повернула некоректний JSON. Спробуйте ще раз.");
    }

    return {
      translation: String(parsed.translation ?? "").trim(),
      partOfSpeech: String(parsed.partOfSpeech ?? "noun").trim(),
      example: String(parsed.example ?? "").trim(),
    };
  } catch (err) {
    logAiCall({
      feature: "ai-1",
      ms: performance.now() - startedAt,
      ok: false,
      error: err.message,
    });
    throw err;
  }
}