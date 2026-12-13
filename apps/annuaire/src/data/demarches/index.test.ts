import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { ALL_DEMARCHES, DEMARCHE_THEMES } from "./index";
import type { Demarche } from "../../lib/types";
import { searchDemarches, getDemarcheById } from "../../lib/search";

const EXPECTED_IDS = [
  "DEM-SALAIRE-IMPAYE",
  "DEM-HEURES-SUP-PRIMES",
  "DEM-BULLETINS-PAIE",
  "DEM-SOLDE-TOUT-COMPTE",
  "DEM-CERTIFICAT-TRAVAIL",
  "DEM-DEMISSION",
  "DEM-MOTIFS-LICENCIEMENT",
  "DEM-CONTESTATION-LICENCIEMENT",
  "DEM-SAISINE-INSPECTION",
  "DEM-CONCILIATION",
  "DEM-SAISINE-TRIBUNAL",
  "DEM-IMMATRICULATION-CNSS",
  "DEM-DROITS-AMU",
];

function readDemarcheJsonFiles(): { file: string; data: Demarche }[] {
  const dir = path.resolve(__dirname);
  const results: { file: string; data: Demarche }[] = [];
  for (const file of fs.readdirSync(dir).filter((entry) => entry.endsWith(".json"))) {
    const parsed: unknown = JSON.parse(fs.readFileSync(path.join(dir, file), "utf-8"));
    if (!Array.isArray(parsed)) throw new Error(`${file}: attendu un tableau de fiches`);
    for (const item of parsed) {
      results.push({ file, data: item as Demarche });
    }
  }
  return results;
}

function getCitedArticleNumbers(text: string): string[] {
  const numbers: string[] = [];
  for (const match of text.matchAll(/\bArt\.?\s*([\d\s,–-]+(?:et\s*[\d\s,–-]+)?)/gi)) {
    for (const citation of match[1].match(/\d+\s*[–-]\s*\d+|\d+/g) ?? []) {
      const bounds = citation.match(/\d+/g) ?? [];
      if (bounds.length === 2) {
        const start = Number(bounds[0]);
        const end = Number(bounds[1]);
        for (let article = start; article <= end; article++) numbers.push(String(article));
      } else {
        numbers.push(...bounds);
      }
    }
  }
  return numbers;
}

const files = readDemarcheJsonFiles();
const registryPath = path.resolve(__dirname, "../../../sources/registre-verification.md");
const registry = fs.readFileSync(registryPath, "utf-8");
const registryLines = registry.split(/\r?\n/);

function registryContainsArticles(demarcheId: string, articles: string[]): boolean {
  const wanted = articles.flatMap((article) => article.match(/\d+/g) ?? []);
  const rows = registryLines
    .filter((line) => line.startsWith(`| ${demarcheId} |`))
    .map((line) => line.split("|")[3] ?? "");
  const recorded = rows.flatMap(getCitedArticleNumbers);
  return wanted.every((article) => recorded.includes(article));
}

describe("corpus de démarches issu des deux guides", () => {
  it("contient un fichier JSON par catégorie", () => {
    const filenames = fs.readdirSync(__dirname).filter((file) => file.endsWith(".json")).sort();
    expect(filenames).toEqual([
      "protection-sociale.json",
      "recours.json",
      "remuneration.json",
      "rupture.json",
    ]);
  });

  it("contient les 13 fiches attendues avec des identifiants uniques", () => {
    const ids = ALL_DEMARCHES.map((demarche) => demarche.id).sort();
    expect(ids).toEqual([...EXPECTED_IDS].sort());
    expect(new Set(ids).size).toBe(13);
  });

  it("agrège toutes les fiches des quatre catégories", () => {
    expect(DEMARCHE_THEMES.map((group) => group.items.length)).toEqual([3, 5, 3, 2]);
    expect(DEMARCHE_THEMES.flatMap((group) => group.items)).toHaveLength(13);
    for (const group of DEMARCHE_THEMES) {
      expect(group.items.length).toBeGreaterThan(0);
    }
  });

  it("chaque fiche respecte le schéma étendu", () => {
    const categories = ["remuneration", "rupture", "recours", "protection_sociale"];
    for (const { file, data } of files) {
      expect(data.id, `${file}: id`).toBeTruthy();
      expect(categories, `${file}: categorie`).toContain(data.categorie);
      expect(data.titre, `${file}: titre`).toBeTruthy();
      expect(data.institution, `${file}: institution`).toBeTruthy();
      expect(data.resume, `${file}: resume`).toBeTruthy();
      expect(Array.isArray(data.etapes), `${file}: etapes`).toBe(true);
      expect(Array.isArray(data.documents), `${file}: documents`).toBe(true);
      expect(typeof data.lieu_a_confirmer, `${file}: lieu_a_confirmer`).toBe("boolean");
      expect(Array.isArray(data.mots_cles) && data.mots_cles.length > 0, `${file}: mots_cles`).toBe(true);
      expect(Array.isArray(data.recours), `${file}: recours`).toBe(true);
      expect(Array.isArray(data.preuves), `${file}: preuves`).toBe(true);
      expect(Array.isArray(data.base_legale), `${file}: base_legale`).toBe(true);
      expect(Array.isArray(data.delais), `${file}: delais`).toBe(true);
      expect(Array.isArray(data.fiches_liees), `${file}: fiches_liees`).toBe(true);
      expect(data.source.intitule, `${file}: source.intitule`).toBeTruthy();
      expect(data.source.pages, `${file}: source.pages`).toBeTruthy();
      expect(data.source.url, `${file}: source ne doit pas être une URL`).toBeUndefined();
      expect(data.source.date_verification, `${file}: aucune date de vérification`).toBeUndefined();
      expect(data.statut, `${file}: statut`).toBe("verified");
      expect(data.source.validation_note, `${file}: validation professionnelle`).toContain("Validation professionnelle signalée par l'utilisateur");

      for (const reference of data.base_legale) {
        expect(reference.texte, `${data.id}: référence légale`).toBeTruthy();
        expect(Array.isArray(reference.articles), `${data.id}: articles`).toBe(true);
        expect(reference.statut, `${data.id}: statut de référence légale`).toBe("verified");
      }
      for (const delai of data.delais) {
        expect(delai.libelle, `${data.id}: libellé de délai`).toBeTruthy();
        expect(delai.valeur, `${data.id}: valeur de délai`).toBeTruthy();
        expect(delai.statut, `${data.id}: statut de délai`).toBe("verified");
      }
      for (const tableau of data.tableaux ?? []) {
        expect(tableau.titre, `${data.id}: titre de tableau`).toBeTruthy();
        expect(tableau.colonnes.length, `${data.id}: colonnes`).toBeGreaterThan(0);
        expect(tableau.lignes.length, `${data.id}: lignes`).toBeGreaterThan(0);
        expect(tableau.statut, `${data.id}: statut de tableau`).toBe("verified");
        for (const ligne of tableau.lignes) {
          expect(ligne).toHaveLength(tableau.colonnes.length);
        }
      }
    }
  });

  it("documente la validation professionnelle signalée pour toutes les fiches", () => {
    for (const demarche of ALL_DEMARCHES) {
      expect(demarche.statut).toBe("verified");
      expect(demarche.source.validation_note).toContain("Validation professionnelle signalée par l'utilisateur");
    }
    expect(registry).toContain("l'utilisateur a confirmé qu'un professionnel avait vérifié");
    expect(registry).not.toContain("| to_verify |");
  });

  it("chaque fiche liée pointe vers une fiche existante", () => {
    const ids = new Set(ALL_DEMARCHES.map((demarche) => demarche.id));
    for (const demarche of ALL_DEMARCHES) {
      for (const id of demarche.fiches_liees) {
        expect(ids.has(id), `${demarche.id}: fiche liée ${id}`).toBe(true);
      }
    }
  });

  it("le corpus ne contient ni numéro de téléphone togolais ni adresse postale", () => {
    const content = JSON.stringify(ALL_DEMARCHES);
    const phonePattern = /(?:\+?228[\s().-]?)?(?:90|91|92|93|96|97|98|99)[\s().-]?\d{2}[\s().-]?\d{2}[\s().-]?\d{2}/;
    const addressPattern = /\b(?:B\.?\s*P\.?|rue|quartier)\s+[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ'’-]*/i;
    expect(content).not.toMatch(phonePattern);
    expect(content).not.toMatch(addressPattern);
  });

  it("chaque article cité dans une fiche figure dans le registre de vérification", () => {
    for (const demarche of ALL_DEMARCHES) {
      for (const reference of demarche.base_legale) {
        expect(
          registryContainsArticles(demarche.id, reference.articles),
          `${demarche.id}: articles ${reference.articles.join(", ")}`,
        ).toBe(true);
      }
      for (const delai of demarche.delais) {
        if (!delai.reference) continue;
        const articles = getCitedArticleNumbers(delai.reference);
        expect(
          registryContainsArticles(demarche.id, articles),
          `${demarche.id}: référence du délai ${delai.reference}`,
        ).toBe(true);
      }
    }
  });
});

describe("recherche locale des démarches", () => {
  it("retourne une liste vide pour une requête vide ou composée de mots vides", () => {
    expect(searchDemarches("")).toEqual([]);
    expect(searchDemarches("le la les de des")).toEqual([]);
  });

  it("normalise les accents et la casse", () => {
    const accented = searchDemarches("réclamation").map((hit) => hit.demarche.id);
    const plain = searchDemarches("reclamation").map((hit) => hit.demarche.id);
    const uppercase = searchDemarches("LICENCIEMENT").map((hit) => hit.demarche.id);
    const lowercase = searchDemarches("licenciement").map((hit) => hit.demarche.id);
    expect(accented).toEqual(plain);
    expect(uppercase).toEqual(lowercase);
  });

  it("classe d'abord la réclamation de salaire pour une demande formulée couramment", () => {
    expect(searchDemarches("mon patron ne m'a pas payé")[0]?.demarche.id).toBe("DEM-SALAIRE-IMPAYE");
  });

  it("retrouve une fiche de licenciement parmi les deux premiers résultats sans accent", () => {
    const firstTwo = searchDemarches("licencie sans lettre", 2).map((hit) => hit.demarche.id);
    expect(firstTwo.some((id) => /^DEM-(MOTIFS|CONTESTATION)-LICENCIEMENT$/.test(id))).toBe(true);
  });

  it("pondère les mots-clés avant le titre et le texte, puis applique la limite", () => {
    const full = searchDemarches("salaire", 50);
    const limited = searchDemarches("salaire", 2);
    expect(full[0]?.demarche.mots_cles.some((keyword) => keyword.includes("salaire"))).toBe(true);
    expect(limited).toHaveLength(2);
    expect(searchDemarches("salaire", 0)).toEqual([]);
  });

  it("trie les résultats par score puis statut", () => {
    const results = searchDemarches("licenciement", 50);
    const statusRank = { verified: 0, to_verify: 1, demo: 2 };
    for (let i = 1; i < results.length; i++) {
      const previous = results[i - 1];
      const current = results[i];
      expect(previous.score).toBeGreaterThanOrEqual(current.score);
      if (previous.score === current.score) {
        expect(statusRank[previous.demarche.statut]).toBeLessThanOrEqual(statusRank[current.demarche.statut]);
      }
    }
  });

  it("getDemarcheById trouve une fiche ou retourne undefined", () => {
    expect(getDemarcheById(ALL_DEMARCHES, "DEM-SALAIRE-IMPAYE")?.id).toBe("DEM-SALAIRE-IMPAYE");
    expect(getDemarcheById(ALL_DEMARCHES, "ID-INEXISTANT")).toBeUndefined();
  });
});
