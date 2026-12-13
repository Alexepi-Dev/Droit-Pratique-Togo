# Partie 1 — Site principal : Droit Pratique Togo (`apps/principal`)

Ce document explique l'architecture, les modules et le fonctionnement du site principal **Droit Pratique Togo**, situé dans `apps/principal/`.

---

## 1. Rôle dans le projet

`apps/principal` est l'application citoyenne principale du projet **Droit Pratique Togo — Réseau juridique ouvert**.  
Elle permet à un utilisateur de :
- poser une question juridique générale en langage naturel (orientée droit du travail et protection sociale au Togo) ;
- obtenir une réponse s'appuyant sur un **corpus JSON local** avec affichage des sources et de leur statut de vérification ;
- générer localement un **brouillon de lettre** (modifiable, copiable, téléchargeable en `.txt`) ;
- consulter le **réseau d'agents** et autoriser (ou refuser) la sollicitation d'un site pair externe (`apps/annuaire`) via un mécanisme de consentement explicite.

---

## 2. Pile technique et configuration

- **Frontend** : React 19, TypeScript, Vite (`port 5173` en dev, `4173` en preview), Tailwind CSS v4, `react-router-dom`, `lucide-react`.
- **Backend léger (serverless)** : fonction Vercel `api/chat.ts` jouant le rôle de proxy LLM sécurisé.
- **Tests** : Vitest (`npm run test`).
- **CORS & routage** :
  - `vite.config.ts` expose les fichiers statiques avec `Access-Control-Allow-Origin: *` en développement.
  - `vercel.json` redirige les routes SPA vers `/index.html` et sert `/agent-manifest.json` et `/*.network.json` avec `Access-Control-Allow-Origin: *`.

---

## 3. Interface utilisateur (`src/pages/` et `src/components/`)

Le routage est défini dans `src/App.tsx` autour d'un gabarit commun (`src/components/Layout.tsx`) incluant la navigation, un bandeau permanent d'avertissement (*information générale uniquement*) et le pied de page :

| Route | Page | Rôle |
|---|---|---|
| `/` | `HomePage.tsx` | Présentation des domaines (*Droit du travail* disponible, *Droit de la famille* bientôt, *Démarches administratives* via site pair), exemples de questions et accès rapide. |
| `/assistant` | `AssistantPage.tsx` | Interface conversationnelle avec l'agent `accueil`, suivi en temps réel des délégations, modale de **consentement explicite** avant appel au site pair, affichage des sources et générateur de brouillons de lettres. |
| `/references` | `ReferencesPage.tsx` | Explorateur du corpus local avec recherche, filtrage par statut (`verified`, `to_verify`, `demo`) et consultation article par article. |
| `/reseau` | `NetworkPage.tsx` | Vue transparente sur `agent-manifest.json`, la liste des agents du réseau principal, la politique pair (`closed`) et le statut de disponibilité du site pair (`annuaire`). |
| `/parametres` | `SettingsPage.tsx` | Réglage des bornes d'exécution (`maxDepth`, `maxAgentCalls`, `maxDurationMs`, `maxRetriesPerAgent`) enregistrées dans `localStorage`, informations de confidentialité et bouton de réinitialisation de session. |

---

## 4. Cœur applicatif (`src/lib/` et `src/data/`)

### a) Runtime agentique (`src/lib/runtime.ts`)
La classe `AgentRuntime` orchestre l'exécution côté navigateur selon deux modes résolus dans `AssistantPage.tsx` (`VITE_USE_PROXY=true` → `"server"`, sinon `"demo"`) :
- **Mode `"demo"` (sans clé API)** :
  - `detectDomain()` oriente vers `agent-famille`, `agent-travail` ou `demarches`.
  - `agent-travail` exécute une recherche locale déterministe (`searchLegalCorpus`) sur les corpus réel et démo, puis compose une réponse structurée (`composeWorkAnswer`) avec les références trouvées.
  - Si la question porte sur les démarches (`salaire`, `licenci`, `document`, `demarche`, `contester`), `maybeCallPeer()` demande le consentement utilisateur avant de consulter le site pair.
- **Mode `"server"` (avec proxy `/api/chat`)** :
  - L'agent `accueil` dialogue avec le LLM en disposant d'outils (*function calling*) : `search_legal_corpus`, `generate_letter_draft`, `delegate_to_agent`, et `call_peer_demarches`.
- **Garde-fous d'exécution** : vérification continue de la profondeur max, du nombre maximal d'appels d'agents, de la durée maximale, des tentatives par agent et support de l'arrêt manuel (`runtime.stop()`).

### b) Corpus juridique & recherche (`src/data/` et `src/lib/corpus.ts`)
- **Corpus réel (`corpusTravail` dans `src/data/corpus.ts`)** : agrège les textes JSON extraits (`src/data/corpus/TG-CODE-TRAVAIL-2021.json`, `TG-LOI-2022-CODE-SECURITE-SOCIALE.json`, `TG-JO-2022-11-15.json`, `TG-LOI-2021-022-AMU.json`) et la fiche d'orientation institutionnelle vérifiée `TG-TRAVAIL-INSPECTION`.
- **Corpus démo (`corpusDemo` dans `src/data/corpus-base.ts`)** : exemples fictifs utilisés uniquement en démonstration et clairement étiquetés `[DÉMO FICTIF]`.
- **Moteur de recherche (`src/lib/corpus.ts`)** : `searchLegalCorpus` normalise les accents, élimine les mots vides français, pondère les correspondances (`keywords` > `title` > `text` > préfixe) et trie par score puis par statut (`verified` > `to_verify` > `demo`).

### c) Génération de lettres (`src/lib/letters.ts`)
`generateLetterDraft()` produit localement 4 modèles de courriers (`salaire_impaye`, `demande_explication`, `demande_documents`, `reclamation_generale`) assortis d'un avertissement obligatoire et exportables en `.txt` via `downloadText()`.

---

## 5. Proxy IA serveur (`api/chat.ts`)

Conçu pour Vercel Serverless Functions afin que la clé API (`LLM_API_KEY`) ne soit jamais exposée au navigateur :
- **Contrôle d'origine strict** : vérifie l'en-tête `Origin` contre `ALLOWED_ORIGINS` (sinon `403` ou `503` si non configuré).
- **Limitation de débit** : compteur en mémoire par IP (`20` requêtes par fenêtre de `10` minutes, statut `429` avec `Retry-After`).
- **Validation stricte du payload** : maximum `40` messages, `12 000` caractères par message, `60 000` caractères au total, `12` outils maximum.
- **Paramètres imposés côté serveur** : le serveur force `LLM_MODEL` (défaut `allam-2-7b`), `LLM_BASE_URL` (défaut `https://api.groq.com/openai/v1`), `max_tokens` (`1024`), `temperature` (`<= 0.4`) et applique un timeout de `25 s`.

---

## 6. Fichiers Open Agentic Web (`public/`) et tests (`src/__tests__/`)

- `public/agent-manifest.json` : déclare le réseau `droit_pratique_togo` (`front_man: "accueil"`), les `allowed_peers` et une `peer_policy` en mode `"closed"`.
- `public/droit_pratique_togo.network.json` : définit les agents `accueil`, `agent-travail` et `agent-famille`, leurs instructions, leurs paramètres JSON Schema et les chaînes de remplacement (`{disclaimer}`, `{grounding}`).
- `src/__tests__/` : 6 suites Vitest couvrant le proxy (`chat-proxy.test.ts`), le schéma du corpus (`corpus-schema.test.ts`), la recherche (`corpus.test.ts`), les lettres (`letters.test.ts`), les manifestes (`manifest.test.ts`) et l'absence de secrets (`security.test.ts`).
