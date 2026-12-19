import { useEffect, useState } from "react";
import {
  createWord,
  deleteWord,
  getAllWords,
  updateWord,
} from "./lib/localDb.js";
import { generateWordCard } from "./services/aiClient.js";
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
      if (editingId) {
        updateWord(editingId, form);
      } else {
        createWord(form);
      }
      setForm(EMPTY_FORM);
      setEditingId(null);
      loadWords();
    } catch (err) {
      setError(err.message);
    }
  }

  function handleDelete(item) {
    if (!window.confirm(`Видалити слово "${item.word}"?`)) return;
    try {
      setError("");
      deleteWord(item.id);
      loadWords();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main className="app-shell">
      <header className="app-header">
        <a className="brand" href="/">
          <span className="brand-mark">V</span>
          <span>VocabMaster</span>
        </a><br>

        </br>
        <span> Словник англійської</span>
      </header>

      <section className="welcome">
        <div>
          <h1>Ваш розумний словник англійської</h1>
          <p>Введіть слово — AI запропонує переклад, частину мови та приклад.</p>
        </div>
        <div>
          <strong>{words.length}</strong> слів
        </div>
      </section>

      {error && (
        <div className="ai-response" style={{ color: "#dc2626" }}>
          {error}
        </div>
      )}
      {aiNotice && (
        <div className="ai-response" style={{ color: "#1d4ed8" }}>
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
            <span>{words.length}</span>
          </div>
          <ul className="word-list">
            {words.map((w) => (
              <li key={w.id} className="word-card">
                <div>
                  <strong>{w.word}</strong> — {w.translation}
                </div>
                {w.example_sentence && (
                  <p style={{ margin: "6px 0", color: "#64748b" }}>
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
    </main>
  );
}