import type { Demarche, DemarcheSearchHit } from "./types";
import { ALL_DEMARCHES } from "../data/demarches";

const STOP_WORDS = new Set([
  "le", "la", "les", "de", "des", "du", "un", "une", "et", "ou", "a", "au", "aux", "en", "pour", "par", "sur",
  "que", "qui", "quoi", "comment", "mon", "ma", "mes", "son", "sa", "ses", "je", "nous", "vous", "il", "elle",
  "ils", "elles", "ne", "pas", "plus", "dans", "est", "sont", "avec", "sans", "ce", "cette", "ces", "se", "si",
  "faire", "peut", "puis", "quel", "quelle", "quels", "quelles", "tout", "tous", "toute", "toutes", "etre", "avoir",
  "doit", "ou", "où", "comment", "pourquoi", "combien", "quand", "sur", "sous", "vers", "chez", "depuis", "pendant"
]);

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(text: string): string[] {
  return normalize(text).split(" ").filter((t) => t.length > 2 && !STOP_WORDS.has(t));
}

interface IndexedDemarche {
  demarche: Demarche;
  hayTitre: string;
  hayMotsCles: string;
  hayResume: string;
  hayEtapes: string;
  hayDocuments: string;
  hayInstitution: string;
}

function buildIndex(demarches: Demarche[]): IndexedDemarche[] {
  return demarches.map((d) => ({
    demarche: d,
    hayTitre: normalize(d.titre),
    hayMotsCles: normalize(d.mots_cles.join(" ")),
    hayResume: normalize(d.resume),
    hayEtapes: normalize(d.etapes.join(" ")),
    hayDocuments: normalize(d.documents.join(" ")),
    hayInstitution: normalize(d.institution),
  }));
}

const STATUS_RANK = { verified: 0, to_verify: 1, demo: 2 } as const;
const INDEX = buildIndex(ALL_DEMARCHES);

export function searchDemarches(query: string, limit = 10): DemarcheSearchHit[] {
  const qTokens = tokenize(query);
  if (qTokens.length === 0) return [];

  const hits: DemarcheSearchHit[] = [];

  for (const entry of INDEX) {
    let score = 0;
    for (const t of qTokens) {
      let tokenScore = 0;
      if (entry.hayMotsCles.includes(t)) tokenScore += 4;
      if (entry.hayTitre.includes(t)) tokenScore += 3;
      if (entry.hayResume.includes(t)) tokenScore += 2;
      if (entry.hayEtapes.includes(t)) tokenScore += 2;
      if (entry.hayDocuments.includes(t)) tokenScore += 2;
      if (entry.hayInstitution.includes(t)) tokenScore += 1;

      if (tokenScore === 0) {
        const words = (entry.hayMotsCles + " " + entry.hayTitre).split(" ");
        if (words.some((w) => w.length > 2 && (w.startsWith(t) || t.startsWith(w)))) {
          tokenScore += 1;
        }
      }
      if (tokenScore > 0) score += tokenScore;
    }
    if (score > 0) {
      hits.push({ demarche: entry.demarche, score });
    }
  }

  hits.sort((a, b) =>
    b.score - a.score ||
    STATUS_RANK[a.demarche.statut] - STATUS_RANK[b.demarche.statut] ||
    a.demarche.titre.localeCompare(b.demarche.titre)
  );

  return hits.slice(0, Math.max(0, Math.floor(limit)));
}

export function getDemarcheById(demarches: Demarche[], id: string): Demarche | undefined {
  return demarches.find((d) => d.id === id);
}