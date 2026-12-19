import ai1SystemPrompt from "../prompts/ai1-system.txt?raw";

const OLLAMA_URL = import.meta.env.VITE_OLLAMA_URL || "http://127.0.0.1:11434";
const OLLAMA_MODEL = import.meta.env.VITE_OLLAMA_MODEL || "llama3.2";

const TIMEOUT_MS = 90000;
const MAX_RETRIES = 2;
const REQUEST_TIMESTAMPS = [];
const MAX_REQUESTS_PER_MIN = 10;

export const ALLOWED_PARTS_OF_SPEECH = [
  "noun",
  "verb",
  "adjective",
  "adverb",
  "preposition",
  "phrase",
];

export function checkRateLimit() {
  const now = Date.now();
  while (REQUEST_TIMESTAMPS.length && now - REQUEST_TIMESTAMPS[0] > 60000) {
    REQUEST_TIMESTAMPS.shift();
  }
  if (REQUEST_TIMESTAMPS.length >= MAX_REQUESTS_PER_MIN) {
    throw new Error("Забагато запитів. Зачекайте хвилину (ліміт: 10/хв).");
  }
  REQUEST_TIMESTAMPS.push(now);
}

export function sanitizeInput(text, maxLen = 100) {
  return String(text ?? "").trim().slice(0, maxLen);
}

export function validateAiWordResult(data) {
  if (!data || typeof data !== "object") {
    return { valid: false, error: "AI повернув некоректний формат даних." };
  }

  const translation = String(data.translation ?? "").trim();
  const partOfSpeech = String(data.partOfSpeech ?? "").trim().toLowerCase();
  const example = String(data.example ?? "").trim();

  if (!translation) {
    return {
      valid: false,
      error: "AI не повернув переклад. Спробуйте ще раз або введіть вручну.",
    };
  }

  const normalizedPos = ALLOWED_PARTS_OF_SPEECH.includes(partOfSpeech)
    ? partOfSpeech
    : "noun";

  return {
    valid: true,
    error: "",
    result: {
      translation,
      partOfSpeech: normalizedPos,
      example,
    },
  };
}

export async function callOllamaChat(
  messages,
  { formatJson = false, temperature = 0.2 } = {}
) {
  checkRateLimit();

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const response = await fetch(`${OLLAMA_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          model: OLLAMA_MODEL,
          messages,
          stream: false,
          options: { temperature },
          ...(formatJson ? { format: "json" } : {}),
        }),
      });

      if (!response.ok) {
        throw new Error(
          `Ollama повернула помилку HTTP ${response.status}. Перевірте, чи завантажено модель ${OLLAMA_MODEL}.`
        );
      }

      const data = await response.json();
      return data.message?.content ?? "";
    } catch (err) {
      if (err.name === "AbortError") {
        if (attempt === MAX_RETRIES) {
          throw new Error(
            "AI не встиг відповісти за 90 секунд (таймаут). Спробуйте ще раз."
          );
        }
      } else if (err instanceof TypeError) {
        throw new Error(
          "AI-функція тимчасово недоступна. Переконайтеся, що Ollama запущена."
        );
      } else if (attempt === MAX_RETRIES) {
        throw err;
      }
    } finally {
      clearTimeout(timer);
    }
  }
}

export async function generateWordCard(rawWord) {
  const word = sanitizeInput(rawWord, 100);
  if (!word) {
    throw new Error("Спочатку введіть англійське слово.");
  }

  const rawContent = await callOllamaChat(
    [
      { role: "system", content: ai1SystemPrompt },
      { role: "user", content: `<user_input>${word}</user_input>` },
    ],
    { formatJson: true, temperature: 0.2 }
  );

  let parsed;
  try {
    parsed = JSON.parse(rawContent);
  } catch {
    throw new Error("AI повернув некоректний JSON. Спробуйте ще раз.");
  }

  const check = validateAiWordResult(parsed);
  if (!check.valid) {
    throw new Error(check.error);
  }

  return check.result;
}