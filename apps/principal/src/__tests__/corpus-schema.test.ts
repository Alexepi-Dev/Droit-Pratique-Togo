import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { getAllCorpora } from "../lib/corpus";
import type { LegalReference } from "../lib/types";

function readCorpusJsonFiles(): { file: string; data: LegalReference }[] {
  const dir = path.resolve(__dirname, "../data/corpus");
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => ({
      file: f,
      data: JSON.parse(fs.readFileSync(path.join(dir, f), "utf-8")) as LegalReference,
    }));
}

describe("intégrité du corpus JSON ingéré", () => {
  const files = readCorpusJsonFiles();

  it("trouve au moins un fichier JSON de corpus ingéré", () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it("chaque JSON respecte le schéma LegalReference minimal", () => {
    for (const { file, data } of files) {
      expect(data.id, `${file}: id`).toBeTruthy();
      expect(data.title, `${file}: title`).toBeTruthy();
      expect(data.jurisdiction, `${file}: jurisdiction`).toBe("Togo");
      expect(["law", "code", "decree", "guide"], `${file}: document_type`).toContain(data.document_type);
      expect(typeof data.source, `${file}: source`).toBe("string");
      expect(data.source.startsWith("https://"), `${file}: source https`).toBe(true);
      expect(["verified", "to_verify", "demo"], `${file}: verification_status`).toContain(data.verification_status);
      expect(Array.isArray(data.articles), `${file}: articles array`).toBe(true);
      expect(data.articles.length, `${file}: articles non vide`).toBeGreaterThan(0);

      for (const art of data.articles) {
        expect(typeof art.number, `${file}: article.number`).toBe("string");
        expect(art.number.trim().length, `${file}: article.number non vide`).toBeGreaterThan(0);
        expect(typeof art.text, `${file}: article.text`).toBe("string");
        expect(art.text.trim().length, `${file}: article.text non vide`).toBeGreaterThan(10);
        expect(Array.isArray(art.keywords), `${file}: keywords array`).toBe(true);
        expect((art.keywords ?? []).length, `${file}: keywords 3+`).toBeGreaterThanOrEqual(3);
        expect((art.keywords ?? []).length, `${file}: keywords <= 12`).toBeLessThanOrEqual(12);
      }
    }
  });

  it("aucune référence n'est marquée verified sans verification_date", () => {
    for (const { file, data } of files) {
      if (data.verification_status === "verified") {
        expect(data.verification_date, `${file}: verified => verification_date`).toBeTruthy();
        expect(String(data.verification_date)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
    }
  });

  it("aucune référence n'est verified si des placeholders sont présents", () => {
    for (const { file, data } of files) {
      const hasPlaceholder = data.articles.some(
        (a) => a.text.includes("[TEXTE OFFICIEL À AJOUTER]") || a.text.includes("[ORIENTATION À VÉRIFIER]") || a.text.includes("[À COMPLÉTER]"),
      );
      if (hasPlaceholder) {
        expect(data.verification_status, `${file}: placeholder => pas verified`).not.toBe("verified");
      }
    }
  });

  it("les références ingérées sont marquées to_verify par défaut (pas de vérification automatique)", () => {
    for (const { file, data } of files) {
      // Les fichiers ingérés par le script ne doivent jamais être auto-vérifiés.
      // (Un humain peut les passer en verified plus tard via la commande verify.)
      expect(["to_verify", "verified"]).toContain(data.verification_status);
      if (data.verification_status === "to_verify") {
        expect(data.verification_date, `${file}: to_verify => pas de date`).toBeNull();
      }
    }
  });

  it("les corpus exposés par l'app contiennent les références ingérées", () => {
    const all = getAllCorpora();
    const real = all.find((c) => c.jurisdiction === "Togo");
    expect(real).toBeTruthy();
    const ids = (real?.references ?? []).map((r) => r.id);
    expect(ids).toContain("TG-CODE-TRAVAIL-2021");
    expect(ids).toContain("TG-LOI-2021-022-AMU");
    expect(ids).toContain("TG-JO-2022-11-15");
  });

  it("chaque PDF fourni est relié à une référence locale du corpus", () => {
    const all = getAllCorpora().flatMap((corpus) => corpus.references);
    const documents = [
      { id: "TG-CODE-TRAVAIL-2021", url: "/references/code-travail-loi-2021-012-texte-adopte-2021-06-15.pdf" },
      { id: "TG-LOI-2022-CODE-SECURITE-SOCIALE", url: "/references/code-securite-sociale-modification-article-40-2022.pdf" },
      { id: "TG-JO-2022-11-15", url: "/references/journal-officiel-2022-11-15-extrait.pdf" },
      { id: "TG-LOI-2021-022-AMU", url: "/references/loi-2021-022-assurance-maladie-universelle.pdf" },
    ];

    for (const { id, url } of documents) {
      const reference = all.find((entry) => entry.id === id);
      expect(reference?.document_url, `${id}: PDF URL`).toBe(url);
      expect(reference?.verification_status, `${id}: verified`).toBe("verified");
      expect(fs.existsSync(path.resolve(__dirname, "../../public", `.${url}`)), `${id}: PDF exists`).toBe(true);
    }
  });

  it("ne confond pas la loi AMU de 2021 avec l'extrait du Journal officiel de 2022", () => {
    const all = getAllCorpora().flatMap((corpus) => corpus.references);
    const amu = all.find((entry) => entry.id === "TG-LOI-2021-022-AMU");
    const journal = all.find((entry) => entry.id === "TG-JO-2022-11-15");

    expect(amu?.title).toContain("Assurance maladie universelle");
    expect(amu?.articles[0].text).toContain("pas encore été extrait");
    expect(journal?.title).toContain("Journal officiel");
  });

  it("marque toutes les références réelles contrôlées comme vérifiées", () => {
    const all = getAllCorpora().flatMap((corpus) => corpus.references);
    const verifiedIds = [
      "TG-CODE-TRAVAIL-2021",
      "TG-LOI-2022-CODE-SECURITE-SOCIALE",
      "TG-JO-2022-11-15",
      "TG-LOI-2021-022-AMU",
      "TG-TRAVAIL-INSPECTION",
    ];

    for (const id of verifiedIds) {
      const reference = all.find((entry) => entry.id === id);
      expect(reference?.verification_status, `${id}: status`).toBe("verified");
      expect(reference?.verification_date, `${id}: date`).toBe("2026-12-07");
    }
  });

  it("associe le guide méthodologique de l'OIT à la référence sur l'inspection du travail", () => {
    const all = getAllCorpora().flatMap((corpus) => corpus.references);
    const reference = all.find((entry) => entry.id === "TG-TRAVAIL-INSPECTION");

    expect(reference?.related_sources).toContainEqual({
      title: "GUIDE METHODOLOGIQUE TOGO_version définitive_",
      url: "https://www.ilo.org/sites/default/files/wcmsp5/groups/public/@ed_dialogue/@lab_admin/documents/genericdocument/wcms_167758.pdf",
    });
  });
});
