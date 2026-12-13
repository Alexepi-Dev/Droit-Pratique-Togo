import type { Demarche } from "../../lib/types";

import remunerationData from "./remuneration.json";
import ruptureData from "./rupture.json";
import recoursData from "./recours.json";
import protectionSocialeData from "./protection-sociale.json";

export interface DemarcheThemeGroup {
  theme: string;
  items: Demarche[];
}

export const DEMARCHE_THEMES: DemarcheThemeGroup[] = [
  { theme: "Rémunération", items: remunerationData as Demarche[] },
  { theme: "Rupture du contrat", items: ruptureData as Demarche[] },
  { theme: "Recours", items: recoursData as Demarche[] },
  { theme: "Protection sociale", items: protectionSocialeData as Demarche[] },
];

export const ALL_DEMARCHES: Demarche[] = DEMARCHE_THEMES.flatMap((group) => group.items);
