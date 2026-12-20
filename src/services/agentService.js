import ai3SystemPrompt from "../prompts/ai3-system.txt?raw";
import { AGENT_TOOL_SCHEMAS, executeAgentTool } from "./agentTools.js";
import {
  checkRateLimit,
  fetchOllamaWithRetry,
  logAiCall,
  validateInputLength,
  wrapPromptData,
} from "./aiHardening.js";

const OLLAMA_URL = import.meta.env.VITE_OLLAMA_URL || "http://127.0.0.1:11434";
const OLLAMA_MODEL = import.meta.env.VITE_OLLAMA_MODEL || "llama3.2";

const MAX_ITERATIONS = 5;

export async function runVocabAgent(userText) {
  const cleanText = validateInputLength(userText, 1000);
  checkRateLimit();

  const startedAt = performance.now();
  let totalInputTokens = 0;
  let totalOutputTokens = 0;

  const actions = [];
  const messages = [
    { role: "system", content: ai3SystemPrompt },
    { role: "user", content: wrapPromptData("user_request", cleanText) },
  ];

  try {
    for (let step = 1; step <= MAX_ITERATIONS; step++) {
      const response = await fetchOllamaWithRetry(`${OLLAMA_URL}/api/chat`, {
        model: OLLAMA_MODEL,
        messages,
        tools: AGENT_TOOL_SCHEMAS,
        stream: false,
        options: {
          temperature: 0.2,
          num_predict: 500,
        },
      });

      const data = await response.json();
      totalInputTokens += data.prompt_eval_count ?? 0;
      totalOutputTokens += data.eval_count ?? 0;

      const assistantMsg = data.message || {};
      messages.push(assistantMsg);

      const toolCalls = assistantMsg.tool_calls;

      if (!Array.isArray(toolCalls) || toolCalls.length === 0) {
        logAiCall({
          feature: "ai-3",
          ms: performance.now() - startedAt,
          inputTokens: totalInputTokens || null,
          outputTokens: totalOutputTokens || null,
          ok: true,
        });

        return {
          answer: assistantMsg.content || "Агент завершив роботу без тексту.",
          actions,
        };
      }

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

    logAiCall({
      feature: "ai-3",
      ms: performance.now() - startedAt,
      inputTokens: totalInputTokens || null,
      outputTokens: totalOutputTokens || null,
      ok: true,
    });

    return {
      answer:
        "Досягнуто ліміту кроків агента (5 ітерацій). Спробуйте уточнити запит.",
      actions,
    };
  } catch (err) {
    logAiCall({
      feature: "ai-3",
      ms: performance.now() - startedAt,
      inputTokens: totalInputTokens || null,
      outputTokens: totalOutputTokens || null,
      ok: false,
      error: err.message,
    });
    throw err;
  }
}