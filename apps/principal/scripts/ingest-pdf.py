#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Ingestion de PDF juridiques togolais vers le format LegalReference (JSON).

Usage:
  python scripts/ingest-pdf.py <fichier.pdf> --id TG-XXX --title "..." --type code|law|decree|guide --source <URL> [--publication-date AAAA-MM-JJ] [--jurisdiction Togo] [--out-dir src/data/corpus]

Verification (manuelle uniquement):
  python scripts/ingest-pdf.py verify <id> --date AAAA-MM-JJ [--dir src/data/corpus]

Contraintes:
- N'invente jamais de texte juridique. Le texte est extrait du PDF.
- Ne marque jamais "verified" automatiquement.
- Si le PDF est scanné (sans couche texte), tente un OCR (Tesseract, fra) et marque le rapport "OCR : relecture obligatoire".
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import re
import sys
from pathlib import Path

try:
    from pypdf import PdfReader
except Exception as e:
    print("ERREUR: pypdf est requis. Installez-le avec: python -m pip install pypdf", file=sys.stderr)
    raise

# --- utilitaires ---

def normalize_spaces(text: str) -> str:
    # Normalise espaces/sauts de ligne sans toucher ponctuation/accents.
    text = text.replace("\u00a0", " ").replace("\u2009", " ").replace("\t", " ")
    # dé-hyphénation en fin de ligne: "tra-\nvail" -> "travail"
    text = re.sub(r"(\w)-\n(\w)", r"\1\2", text)
    # normalise fins de ligne
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    # enlève espaces en fin de ligne
    text = "\n".join(line.rstrip() for line in text.split("\n"))
    # compacte les espaces multiples
    text = re.sub(r"[ ]{2,}", " ", text)
    # compacte trop de lignes vides (garde les paragraphes)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def extract_pages_text(pdf_path: Path) -> tuple[list[str], bool]:
    reader = PdfReader(str(pdf_path))
    pages = []
    total_chars = 0
    for page in reader.pages:
        t = page.extract_text() or ""
        pages.append(t)
        total_chars += len(t.strip())
    # heuristique scan: très peu de texte
    is_scan = (len(reader.pages) > 0 and total_chars / max(len(reader.pages), 1) < 40)
    return pages, is_scan


def ocr_pages(pdf_path: Path) -> list[str]:
    """OCR optionnel. Nécessite pytesseract + pillow + pdf2image + tesseract (fra)."""
    try:
        import pytesseract  # type: ignore
        from pdf2image import convert_from_path  # type: ignore
    except Exception as e:
        raise RuntimeError(
            "PDF scanné détecté mais l'OCR n'est pas disponible. "
            "Installez: pip install pytesseract pdf2image pillow et installez Tesseract OCR avec la langue 'fra'. "
            f"Détail: {e}"
        )
    images = convert_from_path(str(pdf_path))
    texts = []
    for img in images:
        texts.append(pytesseract.image_to_string(img, lang="fra"))
    return texts


def strip_repeated_headers_footers(pages: list[str]) -> list[str]:
    # Repère les lignes qui reviennent sur >= 30% des pages (et au moins 3 pages) parmi les 2 premières/dernières lignes non vides.
    first_lines = []
    last_lines = []
    for p in pages:
        lines = [l.strip() for l in p.splitlines() if l.strip()]
        if not lines:
            first_lines.append("")
            last_lines.append("")
            continue
        first_lines.append(lines[0])
        last_lines.append(lines[-1])
    from collections import Counter
    def repeated(cands):
        c = Counter([x for x in cands if x and len(x) < 120])
        threshold = max(3, int(len(pages) * 0.3))
        return {k for k, v in c.items() if v >= threshold or re.fullmatch(r"\d{1,4}", k)}
    rep = repeated(first_lines) | repeated(last_lines)
    # ajoute motifs fréquents de numérotation de page isolée
    rep_patterns = [re.compile(r"^\s*\d{1,4}\s*$"), re.compile(r"^\s*-\s*\d{1,4}\s*-\s*$")]
    cleaned = []
    for p in pages:
        out = []
        lines = p.splitlines()
        for l in lines:
            s = l.strip()
            if s in rep:
                continue
            if any(pat.match(s) for pat in rep_patterns):
                continue
            out.append(l)
        cleaned.append("\n".join(out))
    return cleaned


ARTICLE_RE = re.compile(
    r"(?m)^(?P<num>Article\s+(?:premier|\d+(?:er)?(?:\s*(?:bis|ter|quater|quinquies|sexies|septies|octies|nonies|decies))?(?:-\d+)?))\s*(?:[:.\-–—]\s*)?",
    re.IGNORECASE,
)

# détection de titres/chapitres/sections pour le contexte
HEADING_RE = re.compile(
    r"(?m)^(?P<h>(TITRE\s+[^\n]+|CHAPITRE\s+[^\n]+|SECTION\s+[^\n]+|SOUS-SECTION\s+[^\n]+|PARAGRAPHE\s+[^\n]+))\s*$",
    re.IGNORECASE,
)


def build_segments(full_text: str) -> list[dict]:
    # trouve les headings et les articles avec positions
    headings = [(m.start(), m.group('h').strip()) for m in HEADING_RE.finditer(full_text)]
    matches = list(ARTICLE_RE.finditer(full_text))
    segments = []
    if not matches:
        return segments
    # contexte heading courant
    def heading_context(pos: int) -> str | None:
        current = [h for p, h in headings if p < pos]
        if not current:
            return None
        # garde les 2-3 derniers niveaux significatifs
        # compactage: enlève doublons adjacents
        compact = []
        for h in current:
            if not compact or compact[-1].lower() != h.lower():
                compact.append(h)
        # ne garder que les derniers (Titre/Chapitre/Section) utiles
        tail = compact[-3:]
        # normalise espaces
        tail = [re.sub(r"\s+", " ", t).strip(" :") for t in tail]
        return " — ".join(tail) if tail else None

    for i, m in enumerate(matches):
        start = m.end()
        end = matches[i + 1].start() if i + 1 < len(matches) else len(full_text)
        num_raw = m.group('num').strip()
        # normalise "Article  premier" -> "Article premier", garde la casse nombre/1er
        num = re.sub(r"\s+", " ", num_raw)
        # uniformise majuscule initiale
        num = num[:1].upper() + num[1:]
        body = full_text[start:end].strip()
        # si la première ligne du body est un titre court en majuscules/gras-like, on le prend comme titre
        title = None
        body_lines = body.splitlines()
        if body_lines:
            first = body_lines[0].strip()
            # titre d'article: ligne courte, souvent majuscules, pas une phrase longue
            if first and len(first) <= 140 and (first.isupper() or re.match(r"^[A-ZÀÂÄÇÉÈÊËÎÏÔÖÙÛÜŸ].{0,120}$", first)) and not re.search(r"[.;:]$", first) and len(body_lines) > 1:
                # évite de confondre avec le début du texte (phrase)
                # heuristique: beaucoup de lettres majuscules ou peu de mots
                letters = [c for c in first if c.isalpha()]
                upper_ratio = (sum(1 for c in letters if c.isupper()) / max(len(letters), 1))
                if upper_ratio > 0.6 or len(first.split()) <= 12:
                    title = first
                    body = "\n".join(body_lines[1:]).strip()
        ctx = heading_context(m.start())
        full_title = title
        if ctx and title:
            full_title = f"{ctx} — {title}"
        elif ctx and not title:
            full_title = ctx
        elif title:
            full_title = title
        segments.append({
            "number": num,
            "title": full_title,
            "text": body,
        })
    return segments
def slugify(s: str) -> str:
    import unicodedata
    s = unicodedata.normalize('NFD', s.lower())
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    s = re.sub(r'[^a-z0-9]+', '-', s).strip('-')
    return s

STOP = set("""le la les de des du un une et ou a au aux en pour par sur que qui quoi comment dont est sont etre ete
ce cette ces cet son sa ses leur leurs mon ma mes ton ta tes notre votre nos vos il elle ils elles on nous vous
ne pas plus moins dans avec sans sous entre chez vers comme si ni mais donc or car
tout toute tous toutes meme memes autre autres peut peuvent doit doivent faire fait afin lorsque lors
sera seront serait auraient ayant avoir sans sous y entre ainsi alors aussi tres bien chaque quelque quelques
article loi code present presente presentes presents disposition dispositions suivant suivante titre chapitre section paragraphe
""".split())

SYNONYMS = {
    "salaire": ["salaire", "remuneration", "paie", "payer"],
    "licenciement": ["licenciement", "renvoi", "congediement"],
    "demission": ["demission"],
    "contrat": ["contrat", "embauche"],
    "conge": ["conge", "conges", "repos"],
    "preavis": ["preavis"],
    "indemnite": ["indemnite", "indemnites"],
    "employeur": ["employeur", "patron"],
    "travailleur": ["travailleur", "salarie", "employe"],
    "sanction": ["amende", "sanction", "penale"],
    "maternite": ["maternite", "grossesse"],
    "maladie": ["maladie", "soins", "sante"],
    "accident": ["accident"],
    "cotisation": ["cotisation", "cotisations"],
    "pension": ["pension", "retraite", "vieillesse"],
    "syndicat": ["syndicat", "syndicats"],
    "harcelement": ["harcelement"],
    "discrimination": ["discrimination"],
    "apprenti": ["apprenti", "apprentissage"],
    "stage": ["stage", "stagiaire"],
}

def normalize_for_kw(text: str) -> str:
    import unicodedata
    t = text.lower()
    t = unicodedata.normalize('NFD', t)
    t = ''.join(c for c in t if unicodedata.category(c) != 'Mn')
    t = re.sub(r"[^a-z0-9\s']", " ", t)
    t = re.sub(r"\s+", " ", t).strip()
    return t

def extract_keywords(number: str, title: str | None, text: str, max_k: int = 10) -> list[str]:
    norm = normalize_for_kw((title or "") + " " + text)
    words = [w for w in norm.split() if len(w) > 3 and w not in STOP and not w.isdigit()]
    freq: dict[str, int] = {}
    for w in words:
        freq[w] = freq.get(w, 0) + 1
    title_norm = normalize_for_kw(title or "")
    title_words = set(title_norm.split())
    scored = []
    for w, c in freq.items():
        score = c + (4 if w in title_words else 0)
        if len(w) >= 8:
            score += 1
        scored.append((score, w))
    scored.sort(key=lambda x: (-x[0], x[1]))
    out: list[str] = []
    seen: set[str] = set()
    for _, w in scored:
        if w in seen:
            continue
        seen.add(w)
        out.append(w)
        if len(out) >= max_k:
            break
    # add domain synonyms present in text (plain-language help)
    for canon, variants in SYNONYMS.items():
        if len(out) >= max_k:
            break
        present = any(normalize_for_kw(v) in norm for v in variants)
        if present and canon not in seen:
            out.append(canon)
            seen.add(canon)
    # ensure 5-10
    if len(out) < 5:
        toks = [w for w in norm.split() if len(w) > 3 and w not in STOP]
        for i in range(len(toks) - 1):
            bg = toks[i] + " " + toks[i + 1]
            if bg not in seen:
                out.append(bg); seen.add(bg)
            if len(out) >= 5:
                break
    # de-dup while preserving order
    final = []
    seen2 = set()
    for k in out:
        if k not in seen2:
            final.append(k); seen2.add(k)
    return final[:max_k]


def detect_missing_numbers(segments: list[dict]) -> list[str]:
    # detect missing in numeric sequence when numbers are simple integers
    nums = []
    for s in segments:
        m = re.search(r"Article\s+(\d+)", s["number"], re.IGNORECASE)
        if m:
            nums.append(int(m.group(1)))
    if not nums:
        return []
    missing = []
    for n in range(min(nums), max(nums) + 1):
        if n not in nums:
            missing.append(str(n))
    return missing


def detect_duplicates(segments: list[dict]) -> list[str]:
    seen = {}
    dups = []
    for s in segments:
        k = s["number"].lower()
        seen[k] = seen.get(k, 0) + 1
    for k, v in seen.items():
        if v > 1:
            dups.append(f"{k} (x{v})")
    return dups


def run_ingest(args) -> int:
    pdf_path = Path(args.file)
    if not pdf_path.exists():
        print(f"ERREUR: fichier introuvable: {pdf_path}", file=sys.stderr)
        return 2
    if not args.id or not args.title or not args.type or not args.source:
        print("ERREUR: --id, --title, --type et --source sont obligatoires.", file=sys.stderr)
        return 2
    if not args.source.startswith("https://"):
        print("ERREUR: --source doit être une URL https:// officielle.", file=sys.stderr)
        return 2
    if args.type not in {"code", "law", "decree", "guide"}:
        print("ERREUR: --type doit être code|law|decree|guide", file=sys.stderr)
        return 2

    print(f"[ingest] Lecture: {pdf_path}")
    pages, is_scan = extract_pages_text(pdf_path)
    ocr_used = False
    ocr_note = None
    if is_scan:
        print("[ingest] PDF scanné détecté (peu ou pas de texte). Tentative OCR (fra)...")
        try:
            pages = ocr_pages(pdf_path)
            ocr_used = True
            ocr_note = "OCR : relecture obligatoire (texte extrait automatiquement d'un PDF scanné)."
            print("[ingest] OCR terminé.")
        except Exception as e:
            print(f"[ingest] OCR indisponible: {e}")
            ocr_note = "PDF scanné détecté. OCR non effectué (dépendance manquante). Extraction texte vide."
            # keep pages as-is (likely empty)

    cleaned_pages = strip_repeated_headers_footers(pages)
    full_text = normalize_spaces("\n\n".join(cleaned_pages))

    segments = build_segments(full_text)
    # If no article found, create a single placeholder-like structure? No: do not invent.
    # Instead emit warning and store empty articles list? Better store as one article per page? no.
    # We'll keep segments as-is; report anomaly.
    articles = []
    for seg in segments:
        text = normalize_spaces(seg["text"])
        articles.append({
            "number": seg["number"],
            "title": seg.get("title") or None,
            "text": text,
            "keywords": extract_keywords(seg["number"], seg.get("title"), text, max_k=10),
        })

    verification_status = "to_verify"  # NEVER auto-verified
    verification_date = None
    source_note_parts = []
    if args.source_note:
        source_note_parts.append(args.source_note)
    if ocr_note:
        source_note_parts.append(ocr_note)
    source_note = " ".join(source_note_parts) if source_note_parts else None

    reference = {
        "id": args.id,
        "title": args.title,
        "jurisdiction": "Togo",
        "source": args.source,
        "source_note": source_note,
        "document_type": args.type,
        "publication_date": args.publication_date or None,
        "verification_date": verification_date,
        "verification_status": verification_status,
        "articles": articles,
    }

    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    out_path = out_dir / f"{args.id}.json"
    out_path.write_text(json.dumps(reference, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    # report
    missing = detect_missing_numbers(articles)
    dups = detect_duplicates(articles)
    empty_articles = [a["number"] for a in articles if len((a.get("text") or "").strip()) < 20]
    pages_without_article = 0
    # rough: pages that contain no "Article" marker
    for p in cleaned_pages:
        if not re.search(r"\bArticle\s+(?:premier|\d+)", p, re.IGNORECASE):
            pages_without_article += 1

    print("")
    print("=== RAPPORT D'INGESTION ===")
    print(f"Fichier: {pdf_path.name}")
    print(f"Pages: {len(pages)}")
    print(f"Articles détectés: {len(articles)}")
    print(f"Sortie: {out_path}")
    print(f"Statut: {verification_status} (jamais vérifié automatiquement)")
    print(f"OCR utilisé: {'oui' if ocr_used else 'non'}")
    if missing:
        print(f"Numéros manquants (séquence détectée): {', '.join(missing[:50])}{' ...' if len(missing)>50 else ''}")
    else:
        print("Numéros manquants: aucun détecté (ou numérotation non séquentielle simple)")
    if dups:
        print(f"Doublons: {', '.join(dups)}")
    else:
        print("Doublons: aucun")
    if empty_articles:
        print(f"Articles vides/suspects (<20 caractères): {', '.join(empty_articles[:30])}")
    else:
        print("Articles vides/suspects: aucun")
    print(f"Pages sans marqueur 'Article': {pages_without_article}/{len(pages)}")
    if len(articles) == 0:
        print("ATTENTION: aucun article détecté. Vérifiez le format du PDF / le découpage.")
    print("===========================")
    print("Prochaine étape: relire les articles extraits puis lancer:")
    print(f"  python scripts/ingest-pdf.py verify {args.id} --date AAAA-MM-JJ --dir {args.out_dir}")
    return 0


def run_verify(args) -> int:
    out_dir = Path(args.dir)
    path = out_dir / f"{args.id}.json"
    if not path.exists():
        print(f"ERREUR: fichier introuvable: {path}", file=sys.stderr)
        return 2
    # validate date
    try:
        dt.date.fromisoformat(args.date)
    except Exception:
        print("ERREUR: --date doit être au format AAAA-MM-JJ", file=sys.stderr)
        return 2
    data = json.loads(path.read_text(encoding="utf-8"))
    data["verification_status"] = "verified"
    data["verification_date"] = args.date
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"OK: {args.id} marqué comme verified (verification_date={args.date}).")
    print("Rappel: ne marquez 'verified' qu'après relecture humaine contre la source officielle.")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Ingestion/vérification de PDF juridiques (Togo) vers JSON LegalReference.")
    sub = parser.add_subparsers(dest="command")

    p_ingest = sub.add_parser("ingest", help="Ingérer un PDF")
    p_ingest.add_argument("file", help="Chemin du PDF")
    p_ingest.add_argument("--id", required=True, help="Identifiant de référence (ex: TG-CODE-TRAVAIL-2021)")
    p_ingest.add_argument("--title", required=True, help="Titre officiel")
    p_ingest.add_argument("--type", required=True, choices=["code", "law", "decree", "guide"], help="Type de document")
    p_ingest.add_argument("--source", required=True, help="URL source officielle (https://...)")
    p_ingest.add_argument("--publication-date", dest="publication_date", default=None, help="Date de publication AAAA-MM-JJ (ou omettre)")
    p_ingest.add_argument("--jurisdiction", default="Togo")
    p_ingest.add_argument("--source-note", dest="source_note", default=None, help="Note de source (optionnelle)")
    p_ingest.add_argument("--out-dir", default="src/data/corpus", help="Dossier de sortie JSON")
    p_ingest.set_defaults(func=run_ingest)

    p_verify = sub.add_parser("verify", help="Marquer une référence comme vérifiée (après relecture humaine)")
    p_verify.add_argument("id", help="Identifiant de référence (nom du fichier JSON sans .json)")
    p_verify.add_argument("--date", required=True, help="Date de vérification AAAA-MM-JJ")
    p_verify.add_argument("--dir", default="src/data/corpus", help="Dossier des JSON")
    p_verify.set_defaults(func=run_verify)

    # Compat: allow old style `ingest-pdf.py <file> --id ...` (no subcommand)
    argv = sys.argv[1:]
    if argv and argv[0] not in {"ingest", "verify", "-h", "--help"}:
        argv = ["ingest"] + argv
    args = parser.parse_args(argv)
    if not hasattr(args, "func"):
        parser.print_help()
        return 1
    return args.func(args)

if __name__ == "__main__":
    raise SystemExit(main())
