import { describe, it, expect } from "vitest";
import { generateLetterDraft } from "../lib/letters";

describe("generateLetterDraft", () => {
  it("génère un brouillon de salaire impayé avec avertissement", () => {
    const d = generateLetterDraft({ kind: "salaire_impaye", nom: "Kofi A.", adresse: "Lomé", destinataire: "Société X", lieuDate: "Lomé, le 1er mai 2026", faits: "3 mois de salaire non payés.", demande: "Le paiement immédiat." });
    expect(d.title).toContain("salaire");
    expect(d.body).toContain("Kofi A.");
    expect(d.body).toContain("Société X");
    expect(d.body).toContain("AVERTISSEMENT");
    expect(d.body).toContain("ne constitue pas un conseil juridique");
  });

  it("inclut des placeholders quand les champs sont vides", () => {
    const d = generateLetterDraft({ kind: "demande_documents", nom: "", adresse: "", destinataire: "", lieuDate: "", faits: "", demande: "" });
    expect(d.body).toContain("[Votre nom");
    expect(d.body).toContain("AVERTISSEMENT");
  });
});
