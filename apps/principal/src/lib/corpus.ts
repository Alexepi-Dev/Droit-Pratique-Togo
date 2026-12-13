import type { Corpus, SearchHit, LegalReference } from "./types";
import { corpusTravail, corpusDemo } from "../data/corpus";

type IndexedArticle = {
  ref: LegalReference;
  number: string;
  title?: string;
  text: string;
  keywords: string[];
  hayTitle: string;
  hayText: string;
  hayKeywords: string;
  hayAll: string;
};

const indexCache = new WeakMap<Corpus, IndexedArticle[]>();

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
  const stop = new Set(["le","la","les","de","des","du","un","une","et","ou","a","au","aux","en","pour","par","sur","que","qui","quoi","comment","mon","ma","mes","son","sa","ses","je","nous","vous","il","elle","ils","elles","ne","pas","plus","dans","est","sont","avec","sans","ce","cette","ces","se","si","faire","peut","puis","quel","quelle","quels","quelles","tout","tous","toute","toutes","etre","avoir","doit"]);
  return normalize(text).split(" ").filter((t) => t.length > 2 && !stop.has(t));
}

function getIndex(corpus: Corpus): IndexedArticle[] {
  const cached = indexCache.get(corpus);
  if (cached) return cached;
  const idx: IndexedArticle[] = [];
  for (const ref of corpus.references) {
    for (const art of ref.articles) {
      const hayTitle = normalize(`${ref.title} ${art.title ?? ""} ${art.number}`);
      const hayText = normalize(art.text);
      const hayKeywords = normalize((art.keywords ?? []).join(" "));
      idx.push({
        ref,
        number: art.number,
        title: art.title,
        text: art.text,
        keywords: art.keywords ?? [],
        hayTitle,
        hayText,
        hayKeywords,
        hayAll: hayKeywords + " " + hayTitle + " " + hayText,
      });
    }
  }
  indexCache.set(corpus, idx);
  return idx;
}

export function getActiveCorpus(demoMode: boolean): Corpus {
  return demoMode ? corpusDemo : corpusTravail;
}

export function getAllCorpora(): Corpus[] {
  return [corpusTravail, corpusDemo];
}

export function searchLegalCorpus(query: string, corpus: Corpus, limit = 6): SearchHit[] {
  const qTokens = tokenize(query);
  if (qTokens.length === 0) return [];
  const idx = getIndex(corpus);
  const hits: SearchHit[] = [];

  for (const entry of idx) {
    let score = 0;
    for (const t of qTokens) {
      let tokenScore = 0;
      if (entry.hayKeywords.includes(t)) tokenScore += 4;
      if (entry.hayTitle.includes(t)) tokenScore += 3;
      if (entry.hayText.includes(t)) tokenScore += 2;
      if (tokenScore === 0) {
        // correspondance préfixe simple (coût limité : on teste les mots du titre/mots-clés d'abord)
        const words = (entry.hayKeywords + " " + entry.hayTitle).split(" ");
        if (words.some((w) => w.length > 2 && (w.startsWith(t) || t.startsWith(w)))) tokenScore += 1;
      }
      if (tokenScore > 0) score += tokenScore;
    }
    if (score > 0) {
      hits.push({
        reference_id: entry.ref.id,
        reference_title: entry.ref.title,
        source: entry.ref.source,
        verification_status: entry.ref.verification_status,
        verification_date: entry.ref.verification_date,
        article_number: entry.number,
        article_title: entry.title,
        excerpt: entry.text,
        score,
      });
    }
  }

  const statusRank = { verified: 0, to_verify: 1, demo: 2 } as const;
  hits.sort((a, b) => b.score - a.score || (statusRank[a.verification_status] - statusRank[b.verification_status]) || a.reference_title.localeCompare(b.reference_title));
  return hits.slice(0, limit);
}

export function searchLegalCorpusMulti(query: string, corpora: Corpus[], limit = 6): SearchHit[] {
  const merged: SearchHit[] = [];
  for (const c of corpora) merged.push(...searchLegalCorpus(query, c, limit));
  const statusRank = { verified: 0, to_verify: 1, demo: 2 } as const;
  merged.sort((a, b) => b.score - a.score || (statusRank[a.verification_status] - statusRank[b.verification_status]));
  // dédup simple
  const seen = new Set<string>();
  const out: SearchHit[] = [];
  for (const h of merged) {
    const k = `${h.reference_id}::${h.article_number}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(h);
    if (out.length >= limit) break;
  }
  return out;
}

export function getReferenceById(corpus: Corpus, id: string): LegalReference | undefined {
  return corpus.references.find((r) => r.id === id);
}

export function corpusStats(corpus: Corpus) {
  const refs = corpus.references.length;
  const articles = corpus.references.reduce((n, r) => n + r.articles.length, 0);
  const verified = corpus.references.filter((r) => r.verification_status === "verified").length;
  const demo = corpus.references.filter((r) => r.verification_status === "demo").length;
  const toVerify = corpus.references.filter((r) => r.verification_status === "to_verify").length;
  return { refs, articles, verified, demo, toVerify };
}
