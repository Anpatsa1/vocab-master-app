# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.


ollama pull nomic-embed-text

# VocabMaster (Варіант 15)

AI-посилений локальний словник англійської мови на **React + Vite + Ollama**. Дозволяє керувати картками слів, автоматично генерувати переклад і приклади, шукати слова за змістом (RAG) та керувати словником через AI-агента.

## Можливості
- **CRUD словника:** додавання, перегляд, редагування та видалення слів із підтвердженням (`src/lib/localDb.js`).
- **AI-1 (Генерація картки слова):** кнопка **«AI: Заповнити»** генерує український переклад, частину мови та англійський приклад у форматі JSON (`src/services/aiClient.js`).
- **AI-2 (RAG-пошук):** семантичний пошук по власних словах за косинусною схожістю векторів з цитуванням джерел `[1]`, `[2]` та автоматичним оновленням індексу (`src/services/ragService.js`).
- **AI-3 (AI-агент з Tool Calling):** виконує запити звичайною мовою за допомогою 3 інструментів (ліміт — 5 ітерацій, без права видалення):
  - `get_today()` — поточна дата (`yyyy-MM-dd`);
  - `search_words(query)` — пошук слів за змістом;
  - `create_word(word, translation, example)` — створення нового слова з валідацією.

## Вимоги та запуск

1. **Встанови та запусти [Ollama](https://ollama.com/), після чого завантаж моделі:**
   ```bash
   ollama pull llama3.2
   ollama pull nomic-embed-text