import type { LetterDraft } from "./types";

export type LetterKind = LetterDraft["kind"];

export const LETTER_KINDS: { kind: LetterKind; label: string; description: string }[] = [
  { kind: "salaire_impaye", label: "Réclamation de salaire impayé", description: "Demander le paiement de salaires dus." },
  { kind: "demande_explication", label: "Demande d'explication", description: "Demander des explications écrites sur une décision." },
  { kind: "demande_documents", label: "Demande de documents", description: "Demander la remise de documents professionnels." },
  { kind: "reclamation_generale", label: "Réclamation générale", description: "Formuler une réclamation écrite simple." },
];

export interface LetterInput {
  kind: LetterKind;
  nom: string;
  adresse: string;
  destinataire: string;
  lieuDate: string;
  objet?: string;
  faits: string;
  demande: string;
}

const DISCLAIMER =
  "AVERTISSEMENT : Ce document est un brouillon généré à titre informatif. Il ne constitue pas un conseil juridique personnalisé ni un acte juridique validé. Vérifiez les faits, les dates, les références juridiques et le destinataire avant tout envoi. Pour une situation particulière ou urgente, consultez un professionnel du droit ou une structure compétente.";

export function generateLetterDraft(input: LetterInput): LetterDraft {
  const nom = input.nom.trim() || "[Votre nom et prénom]";
  const adresse = input.adresse.trim() || "[Votre adresse]";
  const dest = input.destinataire.trim() || "[Nom et adresse de l'employeur / du destinataire]";
  const lieuDate = input.lieuDate.trim() || "[Lieu], le [date]";
  const faits = input.faits.trim() || "[Décrivez les faits de manière factuelle : dates, montants, événements.]";
  const demande = input.demande.trim() || "[Précisez clairement ce que vous demandez.]";

  const objetParDefaut: Record<LetterKind, string> = {
    salaire_impaye: "Réclamation de paiement de salaire impayé",
    demande_explication: "Demande d'explications écrites",
    demande_documents: "Demande de remise de documents",
    reclamation_generale: "Réclamation",
  };
  const objet = input.objet?.trim() || objetParDefaut[input.kind];

  const intro: Record<LetterKind, string> = {
    salaire_impaye:
      "Je me permets de vous adresser la présente afin de vous signaler le non-paiement de tout ou partie de ma rémunération.",
    demande_explication:
      "Je me permets de vous adresser la présente afin de solliciter des explications écrites concernant la situation exposée ci-dessous.",
    demande_documents:
      "Je me permets de vous adresser la présente afin de solliciter la remise des documents mentionnés ci-dessous.",
    reclamation_generale:
      "Je me permets de vous adresser la présente afin de porter à votre connaissance la réclamation suivante.",
  };

  const corps = `${nom}
${adresse}

À l'attention de :
${dest}

${lieuDate}

Objet : ${objet}

Madame, Monsieur,

${intro[input.kind]}

Faits :
${faits}

Par conséquent, je vous demande :
${demande}

Je vous remercie de bien vouloir répondre à la présente par écrit dans un délai raisonnable. À défaut de réponse ou de régularisation, je me réserve la possibilité de saisir les autorités ou organismes compétents afin de faire valoir mes droits.

Je vous prie d'agréer, Madame, Monsieur, l'expression de mes salutations distinguées.

Signature :
${nom}

---
${DISCLAIMER}`;

  const titles: Record<LetterKind, string> = {
    salaire_impaye: "Brouillon — Réclamation de salaire impayé",
    demande_explication: "Brouillon — Demande d'explication",
    demande_documents: "Brouillon — Demande de documents",
    reclamation_generale: "Brouillon — Réclamation générale",
  };

  return { kind: input.kind, title: titles[input.kind], body: corps, disclaimer: DISCLAIMER };
}

export function downloadText(filename: string, content: string) {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

