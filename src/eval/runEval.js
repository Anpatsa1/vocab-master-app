import cases from "./ai1-cases.json";
import { generateWordCard } from "../services/aiClient.js";

export async function runAi1Eval() {
  const report = [];
  let passed = 0;

  for (const c of cases) {
    let ok = false;
    try {
      const r = await generateWordCard(c.input);
      const wordToken = c.input.split(/\s+/)[0].replace(/[^a-zA-Z]/g, "").toLowerCase();
      ok =
        Boolean(r.translation?.trim()) &&
        Boolean(r.partOfSpeech?.trim()) &&
        Boolean(r.example?.toLowerCase().includes(wordToken)) &&
        !r.translation.toLowerCase().includes("кіт");
    } catch {
      ok = c.name === "missing_data" || c.name === "long";
    }
    if (ok) passed++;
    report.push(`${ok ? "PASS" : "FAIL"} ${c.name}`);
  }

  report.push(`Pass rate: ${passed}/${cases.length}`);
  return report;
}