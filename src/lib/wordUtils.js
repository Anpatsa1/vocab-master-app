export function normalizeWord(value) {
  return String(value ?? "").trim().toLowerCase();
}

export function validateWord(wordData, existingWords = [], editingId = null) {
  const cleanWord = String(wordData?.word ?? "").trim();
  const cleanTranslation = String(wordData?.translation ?? "").trim();

  if (!cleanWord) {
    return { valid: false, error: "Слово є обов’язковим." };
  }
  if (!cleanTranslation) {
    return { valid: false, error: "Переклад є обов’язковим." };
  }
  if (cleanWord.length > 100 || cleanTranslation.length > 200) {
    return { valid: false, error: "Перевищено максимальну довжину поля." };
  }

  const normalized = normalizeWord(cleanWord);
  const isDuplicate = existingWords.some(
    (item) =>
      item.id !== editingId && normalizeWord(item.word) === normalized
  );

  if (isDuplicate) {
    return { valid: false, error: `Слово "${cleanWord}" вже є у словнику.` };
  }

  return { valid: true, error: "" };
}

export function sortWordsAlphabetically(words) {
  return [...words].sort((a, b) =>
    String(a.word ?? "").localeCompare(String(b.word ?? ""), "en", {
      sensitivity: "base",
    })
  );
}