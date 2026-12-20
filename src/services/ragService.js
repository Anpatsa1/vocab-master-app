import ai2SystemPrompt from "../prompts/ai2-system.txt?raw";
import {
  getAllWords,
  matchWordsLocal,
  removeWordEmbedding,
  saveWordEmbedding,
} from "../lib/localDb.js";
import {
  checkRateLimit,
  fetchOllamaWithRetry,
  logAiCall,
  validateInputLength,
  wrapPromptData,
} from "./aiHardening.js";

const OLLAMA_URL = import.meta.env.VITE_OLLAMA_URL || "http://127.0.0.1:11434";
const OLLAMA_MODEL = import.meta.env.VITE_OLLAMA_MODEL || "llama3.2";
const OLLAMA_EMBED_MODEL =
  import.meta.env.VITE_OLLAMA_EMBED_MODEL || "nomic-embed-text";

export async function createEmbedding(text) {
  const cleanText = String(text ?? "").trim();
  if (!cleanText) {
    throw new Error("Порожній текст для генерації ембедінгу.");
  }

  const response = await fetchOllamaWithRetry(`${OLLAMA_URL}/api/embeddings`, {
    model: OLLAMA_EMBED_MODEL,
    prompt: cleanText,
  });

  const data = await response.json();
  if (!Array.isArray(data.embedding)) {
    throw new Error("Не вдалося отримати вектор від Ollama.");
  }
  return data.embedding;
}

export async function indexWord(wordItem) {
  const content = `${wordItem.word} — ${wordItem.translation}. Part of speech: ${
    wordItem.partOfSpeech ?? "noun"
  }. Category: ${wordItem.category}. Level: ${wordItem.level}. Example: ${
    wordItem.example_sentence ?? ""
  }`;

  const embedding = await createEmbedding(content);
  saveWordEmbedding(wordItem.id, content, embedding);
}

export function deleteWordIndex(wordId) {
  removeWordEmbedding(wordId);
}

export async function reindexAllWords() {
  const words = getAllWords();
  for (const w of words) {
    await indexWord(w);
  }
  return words.length;
}

export async function askRagDictionary(question, topK = 3) {
  const cleanQuestion = validateInputLength(question, 1000);
  checkRateLimit();

  const startedAt = performance.now();

  try {
    const queryEmbedding = await createEmbedding(cleanQuestion);
    const sources = matchWordsLocal(queryEmbedding, topK);

    const context = sources.length
      ? sources.map((s, idx) => `[${idx + 1}] ${s.content}`).join("\n")
      : "No relevant words found in the dictionary.";

    const userMessage =
      wrapPromptData("context", context) +
      "\n" +
      wrapPromptData("question", cleanQuestion);

    const response = await fetchOllamaWithRetry(`${OLLAMA_URL}/api/chat`, {
      model: OLLAMA_MODEL,
      stream: false,
      messages: [
        { role: "system", content: ai2SystemPrompt },
        { role: "user", content: userMessage },
      ],
      options: {
        temperature: 0.2,
        num_predict: 500,
      },
    });

    const data = await response.json();
    const ms = performance.now() - startedAt;

    logAiCall({
      feature: "ai-2",
      ms,
      inputTokens: data.prompt_eval_count,
      outputTokens: data.eval_count,
      ok: true,
    });

    return {
      answer:
        data.message?.content?.trim() ||
        "У вашому словнику немає записів, які відповідають на це запитання.",
      sources,
    };
  } catch (err) {
    logAiCall({
      feature: "ai-2",
      ms: performance.now() - startedAt,
      ok: false,
      error: err.message,
    });
    throw err;
  }
}