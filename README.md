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



## Надійність і безпека AI

Для стабільної та безпечної роботи всіх AI-функцій (`AI-1`, `AI-2`, `AI-3`) реалізовано:
- **Таймаути та Retry:** обмеження часу очікування відповіді Ollama (90 с) та до 2 повторних спроб для тимчасових збоїв (`429`, `5xx`, таймаут, обрив мережі) із graceful degradation (без Ollama CRUD працює).
- **Обмеження витрат (Rate Limit & Token Limits):** не більше 10 запитів на хвилину (`429`), ліміт довжини вводу (1000 символів) і ліміт вихідних токенів (`num_predict: 500`).
- **Структуроване логування:** запис `feature`, часу виконання (`durationMs`), кількості вхідних/вихідних токенів та статусу у форматі `[AI_LOG]` без паролів і повних текстів.
- **Захист від Prompt Injection:** ізоляція даних XML-подібними тегами (`<user_text>`, `<context>`, `<question>`, `<user_request>`, `<tool_result>`) та обов’язкові блоки `SECURITY:` у всіх системних промптах.
- **Оцінювання якості (Eval):** набір із 5 тестових випадків (`src/eval/ai1-cases.json`, включно з атакою) і раннер `src/eval/runEval.js` для вимірювання `pass rate`.