<p align="center">
  <img src="apps/principal/public/logo-officiel.png" alt="Logo officiel Droit Pratique Togo" width="180" />
</p>

# Droit Pratique Togo — Réseau juridique ouvert

Projet open source pour l'**Open Agentic Web Challenge 2027** (Cognizant / Devpost).

Droit Pratique Togo est une application web qui aide les citoyens togolais à comprendre des démarches juridiques générales grâce à un **réseau d'agents IA** publiés selon le modèle de l'Open Agentic Web (manifeste + définition de réseau JSON data-only). Les réponses s'appuient sur un corpus local, citent les sources utilisées et rappellent les limites (information générale, pas un conseil juridique).

## Ce que fait le MVP

- Question en langage naturel (assistant).
- Orientation par l'agent `accueil` vers le spécialiste (`agent-travail`) ou le domaine prévu (`agent-famille`).
- Recherche locale déterministe dans un corpus JSON (`search_legal_corpus`) — fonctionne **sans clé API** (mode démo).
- Affichage des références/extraits/métadonnées de provenance (avec statut de vérification).
- Génération d'un brouillon de lettre (modifiable, copiable, téléchargeable en `.txt`) — **brouillon à vérifier**.
- **Interopérabilité** : un second site indépendant (« Annuaire des démarches ») publie son propre `agent-manifest.json` + réseau. Le site principal le découvre, affiche son origine/capacités, demande le **consentement explicite** avant tout appel, et ne transmet que la question minimale (jamais la clé API, jamais le récit complet).
- Modes d'IA (priorité) : **BYOK** (clé personnelle, appel direct navigateur → fournisseur) > **IA serveur** (proxy `/api/chat`, clé côté serveur) > **démo** (sans appel IA). Le mode démo reste le parcours garanti.
- Limites d'exécution configurables (profondeur, appels, durée, tentatives) et bouton d'arrêt.

## Structure du projet

```text
apps/
  principal/                 # Site principal (port 5173)
    api/
      chat.ts                # Proxy serverless LLM (clé côté serveur uniquement)
    public/
      agent-manifest.json    # Manifeste agentique public (MVP)
      droit_pratique_togo.network.json  # Définition réseau data-only (JSON)
      favicon.svg
    src/
      agent/                 # (réservé)
      components/Layout.tsx
      data/                  # Corpus local (JSON extraits + corpus démo)
      lib/
        corpus.ts            # Recherche locale déterministe
        letters.ts           # Génération de brouillons
        runtime.ts           # Runtime agentique navigateur (démo + serveur + BYOK)
        types.ts
      pages/                 # Accueil, Assistant, Références, Réseau, Paramètres
      __tests__/             # Vitest (corpus, lettres, manifeste/réseau, sécurité, proxy)
    .env.example             # Modèle de variables d'environnement (sans secret)
    vercel.json              # Config Vercel (SPA + /api + CORS manifestes)

  annuaire/                  # Site pair indépendant (port 5174)
    public/
      agent-manifest.json
      annuaire_demarches.network.json
    src/
      App.tsx                # Page d'information du site pair
    .env.example
    vercel.json

scripts/
  set-peer-origin.mjs        # Met à jour l'origine du pair dans les manifestes/réseaux

DEPLOIEMENT.md               # Guide de déploiement Vercel (sans secret)
```

## Prérequis

- Node.js 22+ (testé avec Node 22)
- npm

## Installation

```bash
# Site principal
cd apps/principal
npm install

# Site pair
cd ../annuaire
npm install
```

## Lancement local

Dans deux terminaux :

```bash
# Terminal 1 - site principal
cd apps/principal
npm run dev
# http://localhost:5173
```

```bash
# Terminal 2 - site pair (annuaire)
cd apps/annuaire
npm run dev
# http://localhost:5174
```

> Les deux serveurs Vite sont configurés avec CORS (`Access-Control-Allow-Origin: *`) pour permettre la découverte des fichiers agentiques.

Pour tester le proxy IA serveur en local (fonctions serverless) :

```bash
cd apps/principal
npx vercel dev
```

Créez `apps/principal/.env.local` à partir de `.env.example` pour renseigner `LLM_API_KEY` localement. **Ne commitez jamais `.env.local`.**

## Build

```bash
cd apps/principal && npm run build
cd ../annuaire && npm run build
```

## Tests

```bash
cd apps/principal
npm run test
```

Tests inclus : recherche corpus, intégrité/schéma du corpus ingéré, génération de brouillon, conformité de base du manifeste/réseau (champs requis, agents, pas de secret), détection de secrets dans le code, et tests du proxy `/api/chat` (origine, validation, limites, modèle imposé, clé côté serveur).

## Déploiement (2 origines)

Le challenge demande que le site pair soit sur une **origine différente**. Le guide complet (variables Vercel, ordre de déploiement, vérifications de sécurité, rotation de clé) est dans [`DEPLOIEMENT.md`](./DEPLOIEMENT.md).

Résumé :
- **Site pair** : déployer `apps/annuaire` sur Vercel (autre projet/origine).
- **Site principal** : déployer `apps/principal` sur Vercel.
- Mettre à jour l'origine du pair dans les manifestes/réseaux du principal :
  ```bash
  node scripts/set-peer-origin.mjs https://<votre-annuaire>.vercel.app
  ```
- Configurer les variables d'environnement du principal (`LLM_API_KEY` côté serveur uniquement, `ALLOWED_ORIGINS`, `VITE_USE_PROXY=true`, etc.). Voir `.env.example` et `DEPLOIEMENT.md`.
- Vérifier que les fichiers `agent-manifest.json` et `*.network.json` sont servis en CORS.

## Corpus juridique (important)

Le corpus contient des textes extraits automatiquement de PDF officiels (marqués **« à vérifier »**) ainsi que des emplacements/entrées de démonstration. Pour un usage réel :
- Vérifier chaque texte sur une source officielle (ex. Légitogo / Journal officiel / ministère compétent).
- Renseigner `source`, `publication_date`, `verification_date`, `verification_status: "verified"`.
- Copier/vérifier l'extrait exact de l'article.
- Ne jamais présenter une source non vérifiée comme officielle.

### Remplacer par le corpus d'un autre pays

1. Ouvrir `apps/principal/src/data/` (corpus JSON) et `apps/principal/src/data/corpus.ts` (intégration).
2. Dupliquer la structure `Corpus` / `LegalReference` / `LegalArticle`.
3. Remplacer `jurisdiction`, titres, sources officielles, articles vérifiés.
4. Adapter les mots-clés (recherche locale) et les exemples de questions dans l'UI.
5. Mettre à jour les textes d'avertissement et le nom du site dans `Layout.tsx` / `HomePage.tsx` / manifestes.

## Clé API & sécurité

- **Mode IA serveur (recommandé pour un déploiement partagé)** : la clé est stockée dans `LLM_API_KEY` (variable d'environnement serveur Vercel). Le navigateur appelle `/api/chat` sans jamais voir la clé. Le proxy impose le modèle, valide/limite les requêtes, applique un quota par IP (best-effort) et un timeout.
- **Mode BYOK** : la clé est saisie par l'utilisateur dans Paramètres et utilisée uniquement depuis le navigateur pour appeler le fournisseur configuré (compatible OpenAI `/chat/completions`). La clé n'est pas mise dans le code, les manifestes, les réseaux publics, ni envoyée au site pair. **Risque** : une clé en frontend est exposée côté navigateur ; utiliser une clé à budget limité et révocable.
- **Mode démo** : aucun appel IA, aucune clé.
- Ne jamais commiter de fichier `.env` réel. Utiliser `.env.example` comme modèle.

## Garde-fous juridiques

- Avertissement affiché sur le site et dans les réponses.
- Aucune invention de règle/article/référence.
- Les références et leur statut de vérification sont affichés.
- Si sources insuffisantes : le système le signale explicitement.

## Limites connues du MVP

- Le corpus contient des textes extraits à relire (« à vérifier ») et des emplacements démo ; aucun statut « vérifié » n'est attribué automatiquement.
- Le runtime BYOK/LLM est implémenté (support OpenAI-compatible) mais la qualité dépend du modèle et du fournisseur ; le mode démo reste le parcours de démonstration garanti.
- La limitation de débit du proxy est en mémoire par instance (best-effort). Pour un quota global strict : Upstash Redis / Vercel KV.
- Pas d'authentification, pas de stockage serveur des conversations, pas d'envoi de lettre.
- Le pair est découvert/chargé côté navigateur ; en production, déployer sur deux origines HTTPS avec CORS.

## Licence

Ce projet est distribué sous licence MIT. Voir le fichier [`LICENSE`](./LICENSE).
