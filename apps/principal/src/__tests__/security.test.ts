import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

function walk(dir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (["node_modules", "dist", ".git", "coverage"].includes(entry.name)) continue;
      walk(full, out);
    } else {
      out.push(full);
    }
  }
  return out;
}

describe("sécurité: absence de secrets dans le code suivi", () => {
  const root = path.resolve(__dirname, "../../..");
  const scanDirs = [
    path.join(root, "apps/principal/src"),
    path.join(root, "apps/principal/public"),
    path.join(root, "apps/principal/api"),
    path.join(root, "apps/annuaire/src"),
    path.join(root, "apps/annuaire/public"),
  ];

  const files = scanDirs.flatMap((d) => walk(d)).filter((f) => /\.(ts|tsx|js|mjs|json|css|html|md)$/.test(f));

  const forbidden: { name: string; re: RegExp }[] = [
    { name: "Clé OpenAI (sk-)", re: /\bsk-[A-Za-z0-9]{20,}\b/ },
    { name: "Clé Groq (gsk_)", re: /\bgsk_[A-Za-z0-9]{20,}\b/ },
    { name: "Clé Google (AIza)", re: /\bAIza[0-9A-Za-z\-_]{20,}\b/ },
    { name: "Bearer token hardcodé", re: /Bearer\s+[A-Za-z0-9\-_\.]{24,}/ },
  ];

  it("ne contient aucun motif de clé API connu", () => {
    const offenders: string[] = [];
    for (const file of files) {
      const content = fs.readFileSync(file, "utf-8");
      for (const rule of forbidden) {
        if (rule.re.test(content)) {
          offenders.push(`${path.relative(root, file)} => ${rule.name}`);
        }
      }
    }
    expect(offenders, `Secrets potentiels détectés:\n${offenders.join("\n")}`).toEqual([]);
  });

  it("ne contient pas d'assignation de clé réelle en dur", () => {
    const offenders: string[] = [];
    const assignRe = /\b(LLM_API_KEY|OPENAI_API_KEY|GROQ_API_KEY|API_KEY)\s*[:=]\s*["'`][^"'`\s]{10,}["'`]/;
    for (const file of files) {
      const content = fs.readFileSync(file, "utf-8");
      if (assignRe.test(content)) {
        offenders.push(path.relative(root, file));
      }
    }
    expect(offenders, `Assignation de secret suspecte:\n${offenders.join("\n")}`).toEqual([]);
  });

  it("les .env.example ne contiennent pas de valeur de clé", () => {
    const envExamples = [path.join(root, "apps/principal/.env.example"), path.join(root, "apps/annuaire/.env.example")];
    for (const f of envExamples) {
      if (!fs.existsSync(f)) continue;
      const content = fs.readFileSync(f, "utf-8");
      expect(content).not.toMatch(/\bLLM_API_KEY\s*=\s*\S+/);
      expect(content).not.toMatch(/\bgsk_[A-Za-z0-9]{10,}/);
      expect(content).not.toMatch(/\bsk-[A-Za-z0-9]{10,}/);
    }
  });
});
