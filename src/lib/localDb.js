import { sortWordsAlphabetically, validateWord } from "./wordUtils.js";

const WORDS_KEY = "vocab_words_v1";
const EMBEDDINGS_KEY = "vocab_embeddings_v1";

function readJson(key, fallback = []) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

// --- CRUD для слів ---
export function getAllWords() {
  return sortWordsAlphabetically(readJson(WORDS_KEY, []));
}

export function createWord(wordData) {
  const words = readJson(WORDS_KEY, []);
  const check = validateWord(wordData, words);
  if (!check.valid) {
    throw new Error(check.error);
  }

  const newWord = {
    id: crypto.randomUUID(),
    word: String(wordData.word).trim(),
    translation: String(wordData.translation).trim(),
    example_sentence: String(wordData.example_sentence || "").trim(),
    category: wordData.category || "Daily",
    level: wordData.level || "B1",
    created_at: new Date().toISOString(),
  };

  words.push(newWord);
  writeJson(WORDS_KEY, words);
  return newWord;
}

export function updateWord(id, wordData) {
  const words = readJson(WORDS_KEY, []);
  const index = words.findIndex((item) => item.id === id);
  if (index === -1) {
    throw new Error("Слово не знайдено.");
  }

  const check = validateWord(wordData, words, id);
  if (!check.valid) {
    throw new Error(check.error);
  }

  const updated = {
    ...words[index],
    word: String(wordData.word).trim(),
    translation: String(wordData.translation).trim(),
    example_sentence: String(wordData.example_sentence || "").trim(),
    category: wordData.category || words[index].category,
    level: wordData.level || words[index].level,
  };

  words[index] = updated;
  writeJson(WORDS_KEY, words);
  return updated;
}

export function deleteWord(id) {
  const words = readJson(WORDS_KEY, []);
  const exists = words.some((item) => item.id === id);
  if (!exists) {
    throw new Error("Слово для видалення не знайдено.");
  }

  writeJson(
    WORDS_KEY,
    words.filter((item) => item.id !== id)
  );
  deleteWordEmbedding(id);
}

// --- Локальне векторне сховище для RAG ---
export function upsertWordEmbedding(wordId, content, embedding) {
  const items = readJson(EMBEDDINGS_KEY, []);
  const filtered = items.filter((item) => item.word_id !== wordId);
  filtered.push({ word_id: wordId, content, embedding });
  writeJson(EMBEDDINGS_KEY, filtered);
}

export function deleteWordEmbedding(wordId) {
  const items = readJson(EMBEDDINGS_KEY, []).filter(
    (item) => item.word_id !== wordId
  );
  writeJson(EMBEDDINGS_KEY, items);
}

// Аліаси для сумісності з ragService.js
export const saveWordEmbedding = upsertWordEmbedding;
export const removeWordEmbedding = deleteWordEmbedding;

function cosineSimilarity(a, b) {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return normA && normB ? dot / (Math.sqrt(normA) * Math.sqrt(normB)) : 0;
}

export function matchWordsLocal(queryEmbedding, matchCount = 5) {
  const items = readJson(EMBEDDINGS_KEY, []);
  return items
    .map((item) => ({
      word_id: item.word_id,
      content: item.content,
      similarity: cosineSimilarity(queryEmbedding, item.embedding),
    }))
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, matchCount);
}