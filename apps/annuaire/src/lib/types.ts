export type Statut = "verified" | "to_verify" | "demo";
export type VerificationStatus = Statut;
export type Categorie = "remuneration" | "rupture" | "recours" | "protection_sociale";

export interface DemarcheSource {
  url?: string;
  intitule: string;
  date_verification?: string;
  pages?: string;
  validation_note?: string;
}

export interface ReferenceLegale {
  texte: string;
  articles: string[];
  statut: Statut;
}

export interface Delai {
  libelle: string;
  valeur: string;
  reference?: string;
  statut: Statut;
}

export interface Tableau {
  titre: string;
  colonnes: string[];
  lignes: string[][];
  statut: Statut;
}

export interface Demarche {
  id: string;
  categorie: Categorie;
  titre: string;
  institution: string;
  resume: string;
  etapes: string[];
  documents: string[];
  lieu_a_confirmer: boolean;
  mots_cles: string[];
  recours: string[];
  preuves: string[];
  base_legale: ReferenceLegale[];
  delais: Delai[];
  tableaux?: Tableau[];
  modele_lettre?: "A" | "B";
  fiches_liees: string[];
  source: DemarcheSource;
  statut: Statut;
}

export interface DemarcheSearchHit {
  demarche: Demarche;
  score: number;
}
