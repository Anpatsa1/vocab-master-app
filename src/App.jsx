import { useEffect, useState } from "react";
import {
  createWord,
  deleteWord,
  getAllWords,
  updateWord,
} from "./lib/localDb.js";
import { generateWordCard } from "./services/aiClient.js";
import {
  askRagDictionary,
  deleteWordIndex,
  indexWord,
  reindexAllWords,
} from "./services/ragService.js";
import { runVocabAgent } from "./services/agentService.js";
import "./App.css";

const EMPTY_FORM = {
  word: "",
  translation: "",
  partOfSpeech: "noun",
  example_sentence: "",
  category: "Daily",
  level: "B1",
};

export default function App() {
  const [words, setWords] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [loadingAi, setLoadingAi] = useState(false);

  const [ragQuestion, setRagQuestion] = useState("");
  const [ragLoading, setRagLoading] = useState(false);
  const [ragResult, setRagResult] = useState(null);
  const [reindexing, setReindexing] = useState(false);

  const [agentPrompt, setAgentPrompt] = useState("");
  const [agentLoading, setAgentLoading] = useState(false);
  const [agentResult, setAgentResult] = useState(null);

  const [error, setError] = useState("");
  const [aiNotice, setAiNotice] = useState("");

  function loadWords() {
    setWords(getAllWords());
  }

  useEffect(() => {
    loadWords();
  }, []);

  async function handleGenerateAi() {
    try {
      setError("");
      setAiNotice("");
      setLoadingAi(true);

      const generated = await generateWordCard(form.word);

      setForm((prev) => ({
        ...prev,
        translation: generated.translation,
        partOfSpeech: generated.partOfSpeech,
        example_sentence: generated.example || prev.example_sentence,
      }));
      setAiNotice(
        "AI заповнив переклад, частину мови та приклад. Перевірте й за потреби виправте перед збереженням."
      );
    } catch (e) {
      setError(e.message);
    } finally {
      setLoadingAi(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    try {
      setError("");
      setAiNotice("");
      const saved = editingId
        ? updateWord(editingId, form)
        : createWord(form);

      setForm(EMPTY_FORM);
      setEditingId(null);
      loadWords();

      indexWord(saved).catch((idxErr) =>
        console.warn("Не вдалося оновити векторний індекс:", idxErr.message)
      );
    } catch (err) {
      setError(err.message);
    }
  }

  function handleDelete(item) {
    if (!window.confirm(`Видалити слово "${item.word}"?`)) return;
    try {
      setError("");
      deleteWord(item.id);
      deleteWordIndex(item.id);
      loadWords();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleReindex() {
    try {
      setError("");
      setAiNotice("");
      setReindexing(true);
      const count = await reindexAllWords();
      setAiNotice(`Успішно проіндексовано слів: ${count}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setReindexing(false);
    }
  }

  async function handleRagSearch() {
    try {
      setError("");
      setRagLoading(true);
      const res = await askRagDictionary(ragQuestion, 3);
      setRagResult(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setRagLoading(false);
    }
  }

  async function handleRunAgent() {
    try {
      setError("");
      setAgentLoading(true);
      const res = await runVocabAgent(agentPrompt);
      setAgentResult(res);
      loadWords(); // оновлюємо список, щоб одразу було видно створені агентом слова
    } catch (err) {
      setError(err.message);
    } finally {
      setAgentLoading(false);
    }
  }

  return (
    <main className="app-shell">
      <header className="app-header">
        <a className="brand" href="/">
          <span className="brand-mark">V</span>
          <span>VocabMaster</span>
        </a>
        <span>Варіант 15 • Словник англійської</span>
      </header>

      <section className="welcome">
        <div>
          <h1>Ваш розумний словник англійської</h1>
          <p>
            Додавайте слова, шукайте за змістом (RAG) та керуйте словником через
            AI-агента.
          </p>
        </div>
        <div>
          <strong>{words.length}</strong> слів
        </div>
      </section>

      {error && (
        <div className="ai-response" style={{ color: "#f43f5e" }}>
          {error}
        </div>
      )}
      {aiNotice && (
        <div className="ai-response" style={{ color: "#10b981" }}>
          {aiNotice}
        </div>
      )}

      <div className="workspace">
        <section className="panel">
          <div className="panel-heading">
            <h2>{editingId ? "Редагувати слово" : "Нове слово"}</h2>
            <button
              type="button"
              className="btn-secondary"
              onClick={handleGenerateAi}
              disabled={loadingAi}
            >
              {loadingAi ? "Генерую…" : "AI: Заповнити"}
            </button>
          </div>
          <form onSubmit={handleSubmit}>
            <input
              placeholder="Англійське слово (напр. resilient)"
              value={form.word}
              onChange={(e) => setForm({ ...form, word: e.target.value })}
            />
            <input
              placeholder="Український переклад"
              value={form.translation}
              onChange={(e) =>
                setForm({ ...form, translation: e.target.value })
              }
            />
            <select
              value={form.partOfSpeech}
              onChange={(e) =>
                setForm({ ...form, partOfSpeech: e.target.value })
              }
            >
              <option value="noun">noun (іменник)</option>
              <option value="verb">verb (дієслово)</option>
              <option value="adjective">adjective (прикметник)</option>
              <option value="adverb">adverb (прислівник)</option>
              <option value="preposition">preposition (прийменник)</option>
              <option value="phrase">phrase (фраза)</option>
            </select>
            <textarea
              placeholder="Приклад у реченні"
              rows={2}
              value={form.example_sentence}
              onChange={(e) =>
                setForm({ ...form, example_sentence: e.target.value })
              }
            />
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              <option>Daily</option>
              <option>IT</option>
              <option>Travel</option>
              <option>Business</option>
            </select>
            <select
              value={form.level}
              onChange={(e) => setForm({ ...form, level: e.target.value })}
            >
              <option>A1</option>
              <option>A2</option>
              <option>B1</option>
              <option>B2</option>
              <option>C1</option>
            </select>
            <button type="submit">{editingId ? "Оновити" : "Зберегти"}</button>
            {editingId && (
              <button
                type="button"
                className="btn-secondary"
                style={{ marginLeft: 8 }}
                onClick={() => {
                  setEditingId(null);
                  setForm(EMPTY_FORM);
                }}
              >
                Скасувати
              </button>
            )}
          </form>
        </section>

        <section className="panel">
          <div className="panel-heading">
            <h2>Мій словник</h2>
            <button
              type="button"
              className="btn-secondary"
              onClick={handleReindex}
              disabled={reindexing}
            >
              {reindexing ? "Індексую…" : "Переіндексувати словник"}
            </button>
          </div>
          <ul className="word-list">
            {words.map((w) => (
              <li key={w.id} className="word-card">
                <div>
                  <strong>{w.word}</strong> — {w.translation}
                </div>
                {w.example_sentence && (
                  <p style={{ margin: "6px 0", color: "#8fa1b3" }}>
                    {w.example_sentence}
                  </p>
                )}
                <div style={{ margin: "8px 0" }}>
                  <span className="badge">{w.level}</span>
                  <span className="badge">{w.category}</span>
                </div>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ marginRight: 8 }}
                  onClick={() => {
                    setEditingId(w.id);
                    setForm({
                      word: w.word,
                      translation: w.translation,
                      partOfSpeech: w.partOfSpeech ?? "noun",
                      example_sentence: w.example_sentence ?? "",
                      category: w.category,
                      level: w.level,
                    });
                  }}
                >
                  Редагувати
                </button>
                <button
                  type="button"
                  className="btn-danger"
                  onClick={() => handleDelete(w)}
                >
                  Видалити
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="ai-grid">
        <section className="panel">
          <div className="panel-heading">
            <h2>Пошук по словнику (RAG)</h2>
          </div>
          <input
            placeholder="Напр.: Які слова пов’язані з подорожами?"
            value={ragQuestion}
            onChange={(e) => setRagQuestion(e.target.value)}
          />
          <button
            type="button"
            onClick={handleRagSearch}
            disabled={ragLoading}
          >
            {ragLoading ? "Шукаю…" : "Запитати"}
          </button>

          {ragResult && (
            <div className="ai-response">
              <div>{ragResult.answer}</div>
              {ragResult.sources?.length > 0 && (
                <>
                  <hr style={{ margin: "12px 0", borderColor: "#253340" }} />
                  <strong>Джерела:</strong>
                  <ul style={{ margin: "6px 0 0", paddingLeft: "20px" }}>
                    {ragResult.sources.map((src, idx) => (
                      <li key={src.word_id}>
                        [{idx + 1}] {src.content}{" "}
                        <small style={{ color: "#8fa1b3" }}>
                          (схожість: {(src.similarity * 100).toFixed(0)}%)
                        </small>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-heading">
            <h2>AI-Агент (Tool Calling)</h2>
          </div>
          <input
            placeholder="Напр.: Склади тест зі слів про подорожі й додай слова, яких бракує"
            value={agentPrompt}
            onChange={(e) => setAgentPrompt(e.target.value)}
          />
          <button
            type="button"
            onClick={handleRunAgent}
            disabled={agentLoading}
          >
            {agentLoading ? "Агент виконує…" : "Виконати"}
          </button>

          {agentResult && (
            <div className="ai-response">
              <div>{agentResult.answer}</div>
              {agentResult.actions?.length > 0 && (
                <>
                  <hr style={{ margin: "12px 0", borderColor: "#253340" }} />
                  <strong>Виконані дії:</strong>
                  <ul style={{ margin: "6px 0 0", paddingLeft: "20px" }}>
                    {agentResult.actions.map((act, idx) => (
                      <li key={idx}>
                        <code>{act}</code>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}