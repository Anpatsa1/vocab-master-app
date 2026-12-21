# VocabMaster (Variant 15)

An AI-powered local English vocabulary dictionary built with **React + Vite + Ollama**. Manage word cards, auto-generate Ukrainian translations and examples, search your vocabulary semantically with RAG, and interact with your dictionary through a safe tool-calling AI agent.

![VocabMaster Main Screen](docs/screenshots/main.png)

## Features

- **Dictionary CRUD:** Add, view, edit, and delete word cards with validation and duplicate checks (`src/lib/localDb.js`). Works seamlessly even without Ollama running (graceful degradation).
- **AI-1 (Word Card Auto-Fill):** Click **"AI: Fill"** to generate a Ukrainian translation, part of speech, and an English example sentence in structured JSON (`src/services/aiClient.js`).
- **AI-2 (RAG Semantic Search):** Search saved words by meaning using vector embeddings and cosine similarity, returning answers with source citations `[1]`, `[2]` and automatic index updates (`src/services/ragService.js`).
- **AI-3 (Tool-Calling AI Agent):** Execute natural-language requests (e.g., *"Create a 10-word quiz"* or *"Add the word resilient"*) using 3 safe tools with a 5-step limit and no destructive permissions:
  - `get_today()` — returns the current date (`yyyy-MM-dd`);
  - `search_words(query)` — searches the vocabulary semantically;
  - `create_word(word, translation, example)` — creates a new validated word card.

## Architecture

```mermaid
flowchart LR
    User[User / Browser] --> UI[React + Vite UI]
    UI --> CRUD[CRUD & Validation]
    UI --> AI1[AI-1: JSON Auto-Fill]
    UI --> AI2[AI-2: RAG Search]
    UI --> AI3[AI-3: AI Agent]
    AI1 --> Chat[Ollama: llama3.2]
    AI2 --> Embed[Ollama: nomic-embed-text]
    AI2 --> Chat
    AI3 --> Chat
    CRUD --> Db[(localStorage / localDb.js)]
    AI2 --> Db
    AI3 --> Db
```

## AI Features

| Feature | What it does | Model | Data sent to the model |
| :--- | :--- | :--- | :--- |
| **AI-1** | Generates Ukrainian translation, part of speech, and example sentence in JSON | `llama3.2` | Target English word wrapped in `<user_text>` |
| **AI-2** | Semantic RAG search over saved word cards with `[1]`, `[2]` citations | `nomic-embed-text` + `llama3.2` | User query and matched cards wrapped in `<context>` |
| **AI-3** | Autonomous agent with 3 safe tools (5-step limit, no delete access) | `llama3.2` | User request and `<tool_result>` outputs |

All models run **locally in Ollama**: user data never leaves your computer.  
**Limitations:** Local `llama3.2` may occasionally produce imperfect Ukrainian phrasing, return less accurate examples for rare idioms, or require retries under heavy load.

## Installation and Run

1. **Install [Node.js](https://nodejs.org/) (v18+), Git, and [Ollama](https://ollama.com/), then pull the required models:**
   ```bash
   ollama pull llama3.2
   ollama pull nomic-embed-text
   ```
2. **Clone the repository and enter the project directory:**
   ```bash
   git clone [https://github.com/Anpatsa1/vocab-master-app.git](https://github.com/Anpatsa1/vocab-master-app.git)
   cd vocab-master-app
   ```
3. **Install dependencies and start the development server:**
   ```bash
   npm install
   npm run dev
   ```
4. **Open the application in your browser:** `http://localhost:5173`
5. *(Optional)* Run the AI-1 evaluation suite (`src/eval/ai1-cases.json`) via `src/eval/runEval.js` to check prompt reliability and injection resistance.

## AI Reliability & Security

- **Timeouts & Retries:** 90-second request timeout for Ollama and up to 2 automatic retries on transient errors (`429`, `5xx`, timeout, network failure).
- **Rate & Token Limits:** Maximum 10 requests per minute (`429`), input length cap (1,000 characters), and output token limit (`num_predict: 500`).
- **Structured Logging:** Logs `feature`, `durationMs`, input/output token counts, and status in `[AI_LOG]` format without exposing secrets or full user texts.
- **Prompt Injection Defense:** Isolates untrusted input using XML-style tags (`<user_text>`, `<context>`, `<question>`, `<user_request>`, `<tool_result>`) paired with `SECURITY:` instructions in system prompts.
- **Quality Evaluation (Eval):** Includes a 5-case test set (`src/eval/ai1-cases.json`, including an injection attack test) and `src/eval/runEval.js` to measure `pass rate`.

## Author

**Andrii Patsai** — [GitHub](https://github.com/Anpatsa1) | [Portfolio](https://anpatsa1.github.io) | `andrij@sfpc.ukr.education`