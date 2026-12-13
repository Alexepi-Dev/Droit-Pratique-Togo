import type { Corpus, LegalReference } from "../lib/types";
import { corpusDemo } from "./corpus-base";

// Corpus réels chargés depuis les JSON générés par scripts/ingest-pdf.py
// (textes extraits des PDF ; vérification humaine requise avant statut "verified")
import codeTravail from "./corpus/TG-CODE-TRAVAIL-2021.json";
import loiSecuriteSociale from "./corpus/TG-LOI-2022-CODE-SECURITE-SOCIALE.json";
import extraitJo2022 from "./corpus/TG-JO-2022-11-15.json";
import loiAmu from "./corpus/TG-LOI-2021-022-AMU.json";

const ingestedReferences: LegalReference[] = [
  codeTravail as unknown as LegalReference,
  loiSecuriteSociale as unknown as LegalReference,
  extraitJo2022 as unknown as LegalReference,
  loiAmu as unknown as LegalReference,
].filter((r) => r && Array.isArray(r.articles) && r.articles.length > 0);

// Orientation institutionnelle vérifiée séparément des textes extraits.
const orientationReferences: LegalReference[] = [
  {
    id: "TG-TRAVAIL-INSPECTION",
    title: "Inspection du travail et règlement des litiges individuels (orientation institutionnelle)",
    jurisdiction: "Togo",
    source: "https://travail.gouv.tg/",
    related_sources: [
      {
        title: "GUIDE METHODOLOGIQUE TOGO_version définitive_",
        url: "https://www.ilo.org/sites/default/files/wcmsp5/groups/public/@ed_dialogue/@lab_admin/documents/genericdocument/wcms_167758.pdf",
      },
    ],
    source_note:
      "Site du ministère chargé du travail. Référence et conformité relues et confirmées par l'utilisateur le 7 décembre 2026.",
    document_type: "guide",
    publication_date: null,
    verification_date: "2026-12-07",
    verification_status: "verified",
    articles: [
      {
        number: "Orientation",
        title: "Saisine de l'inspection du travail",
        text: "L'inspection du travail peut être un point d'orientation pour certains litiges individuels. La procédure et la compétence territoriale dépendent de la situation et peuvent être confirmées auprès du ministère ou de l'inspection compétente.",
        keywords: ["inspection", "travail", "plainte", "litige", "conciliation", "employeur", "salaire"]
      }
    ]
  }
];

export const corpusTravail: Corpus = {
  name: "Corpus droit du travail et social (Togo) — références vérifiées",
  jurisdiction: "Togo",
  description:
    "Textes extraits de PDF fournis et références relues par l'utilisateur. La loi sur l'Assurance maladie universelle est numérisée et n'est pas encore indexée article par article.",
  last_updated: "2026-12-07",
  references: [...ingestedReferences, ...orientationReferences],
};

export { corpusDemo };

export function getActiveCorpus(demoMode: boolean): Corpus {
  return demoMode ? corpusDemo : corpusTravail;
}

export function getAllCorpora(): Corpus[] {
  return [corpusTravail, corpusDemo];
}

export function getWorkCorpus(): Corpus {
  return corpusTravail;
}

