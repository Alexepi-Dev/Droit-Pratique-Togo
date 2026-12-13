import type { Corpus } from "../lib/types";

export const corpusDemo: Corpus = {
  name: "Corpus de démonstration (NON JURIDIQUE)",
  jurisdiction: "Démo",
  description:
    "Données fictives utilisées uniquement pour démontrer le fonctionnement du réseau d'agents. Elles ne représentent PAS des textes juridiques réels et ne doivent pas être utilisées pour une décision juridique.",
  last_updated: "2026-12-07",
  references: [
    {
      id: "DEMO-TRAVAIL-001",
      title: "[DÉMO] Exemple fictif - paiement du salaire",
      jurisdiction: "Togo",
      source: "demo://corpus-local/exemple-salaire",
      source_note: "EXEMPLE FICTIF. Ne pas utiliser comme source juridique.",
      document_type: "guide",
      publication_date: null,
      verification_date: "2026-12-07",
      verification_status: "demo",
      articles: [
        {
          number: "Démo-A",
          title: "Exemple de règle fictive sur le salaire",
          text: "[DÉMO FICTIF] Un employeur doit verser le salaire convenu à la date prévue. En cas de non-paiement, le salarié peut demander par écrit le paiement des sommes dues et conserver les preuves (contrat, bulletins, échanges).",
          keywords: ["salaire", "impayé", "paiement", "employeur", "preuve", "réclamation", "écrit"]
        }
      ]
    },
    {
      id: "DEMO-TRAVAIL-002",
      title: "[DÉMO] Exemple fictif - rupture du contrat",
      jurisdiction: "Togo",
      source: "demo://corpus-local/exemple-rupture",
      source_note: "EXEMPLE FICTIF. Ne pas utiliser comme source juridique.",
      document_type: "guide",
      publication_date: null,
      verification_date: "2026-12-07",
      verification_status: "demo",
      articles: [
        {
          number: "Démo-B",
          title: "Exemple fictif sur licenciement/démission",
          text: "[DÉMO FICTIF] La rupture d'un contrat de travail (licenciement ou démission) doit être documentée. La personne concernée peut demander les motifs, les documents de fin de contrat et vérifier les délais applicables auprès d'une source officielle ou d'un professionnel.",
          keywords: ["licenciement", "démission", "rupture", "préavis", "documents", "motif", "contrat"]
        }
      ]
    },
    {
      id: "DEMO-TRAVAIL-003",
      title: "[DÉMO] Exemple fictif - documents utiles",
      jurisdiction: "Togo",
      source: "demo://corpus-local/exemple-documents",
      source_note: "EXEMPLE FICTIF. Ne pas utiliser comme source juridique.",
      document_type: "guide",
      publication_date: null,
      verification_date: "2026-12-07",
      verification_status: "demo",
      articles: [
        {
          number: "Démo-C",
          title: "Exemple fictif de documents à rassembler",
          text: "[DÉMO FICTIF] Documents souvent utiles : contrat de travail, bulletins de paie, attestations, courriers/emails, pièce d'identité, preuves de présence, tout document montrant les sommes dues ou la décision contestée.",
          keywords: ["documents", "preuve", "contrat", "bulletin", "paie", "attestation", "courrier", "licenciement", "salaire"]
        }
      ]
    }
  ]
};
