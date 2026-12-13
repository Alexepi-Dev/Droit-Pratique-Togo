import { describe, it, expect } from "vitest";
import { searchLegalCorpus, getActiveCorpus, corpusStats } from "../lib/corpus";

describe("searchLegalCorpus", () => {
  it("retourne des résultats pertinents pour salaire impayé (mode démo)", () => {
    const corpus = getActiveCorpus(true);
    const hits = searchLegalCorpus("Mon employeur ne m'a pas payé mon salaire depuis 3 mois", corpus);
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0].reference_id).toContain("DEMO");
    expect(hits.some((h) => /salaire|paiement/i.test(h.excerpt + " " + (h.article_title || "")))).toBe(true);
  });

  it("retourne vide pour requête vide", () => {
    const corpus = getActiveCorpus(true);
    expect(searchLegalCorpus("", corpus)).toEqual([]);
  });

  it("trouve des articles pertinents sur 'salaire impayé' dans le corpus réel extrait", () => {
    const corpus = getActiveCorpus(false);
    const hits = searchLegalCorpus("salaire impayé employeur paiement", corpus);
    expect(hits.length).toBeGreaterThan(0);
    // Doit remonter des résultats du corpus extrait (pas un placeholder vide)
    expect(hits.some((h) => h.reference_id.startsWith("TG-"))).toBe(true);
    expect(hits.some((h) => /salaire|paiement|r[eé]mun[eé]ration/i.test(h.excerpt + " " + (h.article_title || "") + " " + h.article_number))).toBe(true);
    // Aucun texte inventé/placeholder
    expect(hits.every((h) => !h.excerpt.startsWith("[TEXTE OFFICIEL À AJOUTER]"))).toBe(true);
  });

  it("calcule les stats du corpus", () => {
    const stats = corpusStats(getActiveCorpus(true));
    expect(stats.refs).toBeGreaterThan(0);
    expect(stats.articles).toBeGreaterThan(0);
  });

  it("le corpus réel contient les textes extraits", () => {
    const stats = corpusStats(getActiveCorpus(false));
    expect(stats.refs).toBeGreaterThanOrEqual(3);
    expect(stats.articles).toBeGreaterThan(50);
  });
});
