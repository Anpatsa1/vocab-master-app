import ai2SystemPrompt from "../prompts/ai2-system.txt?raw";
import {
  deleteWordEmbedding,
  getAllWords,
  matchWordsLocal,
  upsertWordEmbedding,
} from "../lib/localDb.js";
import { callOllamaChat, sanitizeInput } from "./aiClient.js";

const OLLAMA_URL = import.meta.env.VITE_OLLAMA_URL || "http://127.0.0.1:11434";
const EMBED_MODEL =
  import.meta.env.VITE_OLLAMA_EMBED_MODEL || "nomic-embed-text";

export function buildWordFragment(wordObj) {
  const word = String(wordObj?.word ?? "").trim();
  const translation = String(wordObj?.translation ?? "").trim();
  const example = String(wordObj?.example_sentence ?? "").trim();
  const category = String(wordObj?.category ?? "").trim();
  const level = String(wordObj?.level ?? "").trim();

  return `Слово: ${word}. Переклад: ${translation}.${
    example ? ` Приклад: ${example}` : ""
  } Категорія: ${category}, Рівень: ${level}.`;
}

export async function createEmbedding(text) {
  const res = await fetch(`${OLLAMA_URL}/api/embeddings`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: EMBED_MODEL,
      prompt: text,
    }),
  });

  if (!res.ok) {
    throw new Error(
      `Помилка генерації embedding (HTTP ${res.status}). Перевірте модель ${EMBED_MODEL} в Ollama.`
    );
  }

  const data = await res.json();
  if (!Array.isArray(data.embedding) || !data.embedding.length) {
    throw new Error("Ollama повернула порожній вектор embedding.");
  }

  return data.embedding;
}

export async function indexWord(wordObj) {
  if (!wordObj?.id) return;
  const content = buildWordFragment(wordObj);
  const embedding = await createEmbedding(content);
  upsertWordEmbedding(wordObj.id, content, embedding);
}

export function deleteWordIndex(wordId) {
  if (!wordId) return;
  deleteWordEmbedding(wordId);
}

export async function reindexAllWords() {
  const words = getAllWords();
  for (const word of words) {
    await indexWord(word);
  }
  return words.length;
}

export async function askRagDictionary(rawQuestion, topK = 3) {
  const question = sanitizeInput(rawQuestion, 300);
  if (!question) {
    throw new Error("Введіть запитання для пошуку по словнику.");
  }

  let queryEmbedding;
  try {
    queryEmbedding = await createEmbedding(question);
  } catch (err) {
    if (err instanceof TypeError) {
      throw new Error(
        "AI-пошук тимчасово недоступний. Переконайтеся, що Ollama запущена."
      );
    }
    throw err;
  }

  const matches = matchWordsLocal(queryEmbedding, topK);

  if (!matches.length) {
    return {
      answer:
        "Індекс словника ще порожній. Додайте слова або натисніть «Переіндексувати словник».",
      sources: [],
    };
  }

  const context = matches
    .map((m, i) => `[${i + 1}] ${m.content}`)
    .join("\n");

  const answer = await callOllamaChat(
    [
      { role: "system", content: ai2SystemPrompt },
      {
        role: "user",
        content: `CONTEXT:\n${context}\n\nQUESTION: ${question}`,
      },
    ],
    { temperature: 0.2 }
  );

  return { answer, sources: matches };
}і