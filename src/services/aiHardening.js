const MAX_REQUESTS_PER_MIN = 10;
const WINDOW_MS = 60_000;
const requestTimestamps = [];

export function wrapPromptData(tag, text) {
  const safe = String(text ?? "").replaceAll(`</${tag}>`, "");
  return `<${tag}>\n${safe}\n</${tag}>`;
}

export function validateInputLength(text, maxLength = 1000) {
  const clean = String(text ?? "").trim();
  if (!clean) {
    throw new Error("Введіть непорожній текст.");
  }
  if (clean.length > maxLength) {
    throw new Error(`Текст занадто довгий (максимум ${maxLength} символів).`);
  }
  return clean;
}

export function checkRateLimit() {
  const now = Date.now();
  while (requestTimestamps.length && now - requestTimestamps[0] > WINDOW_MS) {
    requestTimestamps.shift();
  }
  if (requestTimestamps.length >= MAX_REQUESTS_PER_MIN) {
    const err = new Error("Забагато запитів, спробуйте за хвилину.");
    err.status = 429;
    throw err;
  }
  requestTimestamps.push(now);
}

export function logAiCall({ feature, ms, inputTokens, outputTokens, ok, error }) {
  console.info("[AI_LOG]", {
    feature,
    durationMs: Math.round(ms),
    inputTokens: inputTokens ?? null,
    outputTokens: outputTokens ?? null,
    status: ok ? "ok" : "error",
    ...(error ? { error } : {}),
  });
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function fetchOllamaWithRetry(
  url,
  body,
  { timeoutMs = 90_000, maxRetries = 2 } = {}
) {
  let lastError;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (response.ok) {
        return response;
      }

      // Не повторюємо клієнтські помилки 400, 401, 404
      if (response.status >= 400 && response.status < 500 && response.status !== 429) {
        throw new Error(`Помилка AI-сервісу (HTTP ${response.status}).`);
      }

      lastError = new Error(
        response.status === 429
          ? "Забагато запитів, спробуйте за хвилину."
          : "AI-функція тимчасово недоступна, решта застосунку працює."
      );
      lastError.status = response.status;
    } catch (err) {
      clearTimeout(timer);
      if (err.name === "AbortError") {
        lastError = new Error("Перевищено час очікування відповіді AI (таймаут).");
      } else if (err instanceof TypeError) {
        lastError = new Error(
          "AI-функція тимчасово недоступна, решта застосунку працює."
        );
        lastError.status = 503;
      } else {
        throw err;
      }
    }

    if (attempt < maxRetries) {
      await sleep(800 * (attempt + 1));
    }
  }

  throw lastError;
}