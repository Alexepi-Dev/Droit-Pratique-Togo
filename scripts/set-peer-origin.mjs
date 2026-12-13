/**
 * Met à jour le domaine public dans les manifestes du site principal.
 *
 * Usage :
 *   node scripts/set-peer-origin.mjs https://droit-pratique-togo.vercel.app
 *
 * Effets :
 * - apps/principal/public/agent-manifest.json : remplace les origines pair connues
 * - apps/principal/public/droit_pratique_togo.network.json : remplace l'ancien chemin local par /annuaire
 *
 * Aucune clé/secrète n'est manipulée.
 */
import fs from "node:fs";
import path from "node:path";

const newOrigin = (process.argv[2] || "").trim().replace(/\/$/, "");
if (!newOrigin || !/^https?:\/\//.test(newOrigin)) {
  console.error("Usage: node scripts/set-peer-origin.mjs https://votre-annuaire.vercel.app");
  process.exit(1);
}

const root = process.cwd();
const manifestPath = path.join(root, "apps/principal/public/agent-manifest.json");
const networkPath = path.join(root, "apps/principal/public/droit_pratique_togo.network.json");

function replaceInFile(filePath, replacements) {
  let content = fs.readFileSync(filePath, "utf-8");
  const before = content;
  for (const [from, to] of replacements) {
    content = content.split(from).join(to);
  }
  if (content !== before) {
    fs.writeFileSync(filePath, content, "utf-8");
    console.log(`Mis à jour: ${path.relative(root, filePath)}`);
  } else {
    console.log(`Aucun changement: ${path.relative(root, filePath)}`);
  }
}

const oldOrigins = [
  "https://REPLACE_WITH_ANNUAIRE_ORIGIN",
  "http://localhost:5174",
  "http://127.0.0.1:5174",
];

const manifestReplacements = oldOrigins.map((o) => [o, newOrigin]);
// Cas spécifique : l'entrée réseau pointe vers /annuaire_demarches sur l'origine du pair.
const networkReplacements = [
  ["http://localhost:5174/annuaire_demarches", "/annuaire"],
  ["http://127.0.0.1:5174/annuaire_demarches", "/annuaire"],
  ["https://REPLACE_WITH_ANNUAIRE_ORIGIN/annuaire_demarches", "/annuaire"],
  ["http://localhost:5174", newOrigin],
  ["http://127.0.0.1:5174", newOrigin],
  ...oldOrigins.map((o) => [o, newOrigin]),
];

replaceInFile(manifestPath, manifestReplacements);
replaceInFile(networkPath, networkReplacements);

console.log("Terminé. Vérifiez les fichiers puis commitez le changement (sans secret).");
