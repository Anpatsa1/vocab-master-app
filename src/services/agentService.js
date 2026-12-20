import ai3SystemPrompt from "../prompts/ai3-system.txt?raw";
import { AGENT_TOOL_SCHEMAS, executeAgentTool } from "./agentTools.js";

const OLLAMA_URL = import.meta.env.VITE_OLLAMA_URL || "http://127.0.0.1:11434";
const OLLAMA_MODEL = import.meta.env.VITE_OLLAMA_MODEL || "llama3.2";

const MAX_ITERATIONS = 5;

export async function runVocabAgent(userText) {
  const cleanText = String(userText ?? "").trim();
  if (!cleanText) {
    throw new Error("Введіть запит для AI-агента.");
  }

  const actions = [];
  const messages = [
    { role: "system", content: ai3SystemPrompt },
    { role: "user", content: cleanText },
  ];

  for (let step = 1; step <= MAX_ITERATIONS; step++) {
    let response;
    try {
      response = await fetch(`${OLLAMA_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: OLLAMA_MODEL,
          messages,
          tools: AGENT_TOOL_SCHEMAS,
          stream: false,
          options: { temperature: 0.2 },
        }),
      });
    } catch (err) {
      if (err instanceof TypeError) {
        throw new Error(
          "AI-агент тимчасово недоступний. Переконайтеся, що Ollama запущена."
        );
      }
      throw err;
    }

    if (!response.ok) {
      throw new Error(
        `Ollama повернула помилку HTTP ${response.status}. Перевірте, чи підтримує модель ${OLLAMA_MODEL} інструменти.`
      );
    }

    const data = await response.json();
    const assistantMsg = data.message || {};
    messages.push(assistantMsg);

    const toolCalls = assistantMsg.tool_calls;

    // Якщо модель не просить викликати інструменти — це остаточна відповідь
    if (!Array.isArray(toolCalls) || toolCalls.length === 0) {
      return {
        answer: assistantMsg.content || "Агент завершив роботу без тексту.",
        actions,
      };
    }

    // Виконуємо кожен запитаний інструмент і додаємо результат з роллю tool
    for (const call of toolCalls) {
      const toolName = call.function?.name;
      const toolArgs = call.function?.arguments || {};
      const result = await executeAgentTool(toolName, toolArgs, actions);

      messages.push({
        role: "tool",
        content: String(result),
      });
    }
  }

  return {
    answer:
      "Досягнуто ліміту кроків агента (5 ітерацій). Спробуйте уточнити запит.",
    actions,
  };
}