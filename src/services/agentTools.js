import { createWord, getAllWords } from "../lib/localDb.js";
import { validateWord } from "../lib/wordUtils.js";
import { createEmbedding, indexWord } from "./ragService.js";
import { matchWordsLocal } from "../lib/localDb.js";

// Опис інструментів у форматі JSON-схеми для Ollama tool calling
export const AGENT_TOOL_SCHEMAS = [
  {
    type: "function",
    function: {
      name: "get_today",
      description: "Returns today's date in the format yyyy-MM-dd.",
      parameters: {
        type: "object",
        properties: {},
      },
    },
  },
  {
    type: "function",
    function: {
      name: "search_words",
      description:
        "Finds user dictionary words semantically similar to the query. Returns up to 5 matching words with their ids, translations, and examples.",
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description: "Topic or word to search for in the dictionary",
          },
        },
        required: ["query"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_word",
      description:
        "Creates a new English word card in the dictionary. Word and translation are required and the word must not be a duplicate (case-insensitive).",
      parameters: {
        type: "object",
        properties: {
          word: {
            type: "string",
            description: "English word (required, unique)",
          },
          translation: {
            type: "string",
            description: "Ukrainian translation (required)",
          },
          example: {
            type: "string",
            description: "Natural English example sentence containing the word",
          },
        },
        required: ["word", "translation"],
      },
    },
  },
];

export async function executeAgentTool(name, args = {}, actionsLog = []) {
  try {
    if (name === "get_today") {
      const today = new Date().toISOString().slice(0, 10);
      actionsLog.push(`get_today() -> ${today}`);
      return today;
    }

   if (name === "search_words") {
  const query = String(args?.query ?? "").trim();
  actionsLog.push(`search_words("${query}")`);
  if (!query) {
    return 'Error: query must be a non-empty string, e.g. {"query": "travel"}.';
  }

      const embedding = await createEmbedding(query);
      const matches = matchWordsLocal(embedding, 5);
      if (!matches.length) {
        return "No matching words found in the dictionary.";
      }

      return matches
        .map((m) => `id=${m.word_id}; ${m.content}`)
        .join("\n");
    }

    if (name === "create_word") {
      const word = String(args?.word ?? "").trim();
      const translation = String(args?.translation ?? "").trim();
      const example = String(args?.example ?? "").trim();

      actionsLog.push(`create_word("${word}", "${translation}")`);

      const existing = getAllWords();
      const check = validateWord(
        { word, translation, example_sentence: example },
        existing
      );

      if (!check.valid) {
        return `Error: ${check.error}`;
      }

      const created = createWord({
        word,
        translation,
        example_sentence: example,
        category: "Travel",
        level: "B1",
      });

      // Оновлюємо векторний індекс одразу після додавання слова
      indexWord(created).catch((err) =>
        console.warn("Не вдалося проіндексувати слово агента:", err.message)
      );

      return `Created word "${created.word}" (${created.translation}) with id=${created.id}.`;
    }

    actionsLog.push(`unknown_tool("${name}")`);
    return `Error: unknown tool "${name}".`;
  } catch (err) {
    return `Error: ${err.message}`;
  }
}