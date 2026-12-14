# Déploiement (Vercel) — Droit Pratique Togo

Ce guide décrit le déploiement des deux applications en tant que services d'un seul projet Vercel et la configuration de la clé API **sans jamais la mettre dans le code**. Vercel Services est actuellement en bêta.

## 1) Prérequis

- Un compte Vercel.
- Un compte chez un fournisseur d'IA compatible OpenAI (Groq, OpenRouter, Cerebras, Mistral, etc.).
- Une clé API **révocable** et avec **budget/plafond limité**.

## 2) Créer la clé API (fournisseur)

1. Créez une clé sur la console du fournisseur (ex. Groq : https://console.groq.com/).
2. Donnez-lui un nom explicite (ex. `droit-pratique-togo-prod`).
3. Limitez le budget / les quotas si le fournisseur le permet.
4. **Ne collez jamais cette clé** dans un fichier du dépôt, un message Git, une capture d'écran ou un ticket public.

## 3) Créer le projet multi-services

Les services partagent un domaine :

- `principal` est publié à la racine : `https://votre-projet.vercel.app/`.
- `annuaire` est publié sous `/annuaire` : `https://votre-projet.vercel.app/annuaire`.

Dans Vercel, choisissez **Add New Project**, importez le dépôt et gardez le **Root Directory** à la racine du dépôt (`.`). La configuration [vercel.json](./vercel.json) déclare les services et leur routage; ne créez pas deux projets Vercel séparés pour ce mode.

Après le premier déploiement, notez le domaine de production et renseignez-le dans le manifeste :

```bash
node scripts/set-peer-origin.mjs https://votre-projet.vercel.app
```

Puis poussez les changements GitHub; Vercel redéploiera le projet. L'application utilise le chemin `/annuaire` pour contacter le site pair.

Pour déployer uniquement l'Annuaire dans un projet Vercel distinct, choisissez `apps/annuaire` comme **Root Directory**. Dans ce cas, laissez le chemin de base par défaut (`/`) : les fichiers de l'application sont servis à la racine du domaine. Le chemin `/annuaire/` est réservé au mode multi-services décrit ci-dessus.

## 4) Variables d'environnement (Vercel)

À configurer dans **Vercel > Project > Settings > Environment Variables**.

| Nom | Rôle | Exemple | Secret ? | Où |
|---|---|---|---:|---|
| `VITE_USE_PROXY` | Active le mode IA serveur côté navigateur | `true` | Non (public) | Vercel (projet; utilisé au build du principal) |
| `VITE_PROXY_URL` | URL du proxy (par défaut `/api/chat`) | `/api/chat` | Non | Vercel (projet; utilisé au build du principal) |
| `VITE_PEER_ORIGIN` | URL complète du pair; facultative dans le projet multi-services | `https://votre-projet.vercel.app/annuaire` | Non (public) | Vercel (projet; utilisé au build du principal) |
| `LLM_API_KEY` | Clé du fournisseur d'IA | *(valeur fournie par le fournisseur)* | **OUI** | Vercel (projet; utilisée côté serveur) |
| `LLM_BASE_URL` | Base URL compatible OpenAI | `https://api.groq.com/openai/v1` | Non | Vercel (projet; utilisée côté serveur) |
| `LLM_MODEL` | Modèle imposé côté serveur | `allam-2-7b` | Non | Vercel (projet; utilisée côté serveur) |
| `ALLOWED_ORIGINS` | Origines autorisées à appeler `/api/chat` (CORS) | `https://votre-projet.vercel.app` | Non | Vercel (projet; utilisée côté serveur) |
| `VITE_DROIT_PRATIQUE_URL` | URL du principal depuis l'Annuaire; facultative sur le même domaine | `https://votre-projet.vercel.app` | Non (public) | Vercel (projet; utilisé au build de l'Annuaire) |

Notes :
- `VITE_*` est injecté au build dans le code navigateur : **jamais de secret dans un `VITE_*`**.
- `LLM_API_KEY` ne doit **pas** avoir le préfixe `VITE_`.
- Dans ce déploiement, le pair est à `/annuaire` sur le même domaine; `VITE_PEER_ORIGIN` et `VITE_DROIT_PRATIQUE_URL` peuvent donc rester vides.
- `ALLOWED_ORIGINS` doit contenir l'origine exacte du projet (et éventuellement `http://localhost:5173` pour le développement local).

## 5) Mettre la clé dans Vercel (pas à pas)

1. Vercel > projet > **Settings** > **Environment Variables**.
2. Ajoutez `LLM_API_KEY` → collez la clé → cochez **Production** (et Preview si besoin) → Save.
3. Ajoutez `LLM_BASE_URL`, `LLM_MODEL`, `ALLOWED_ORIGINS` et `VITE_USE_PROXY=true`.
4. **Redéployez** (un changement de variable nécessite un redéploiement).

## 6) Test en local

Pour lancer les deux services ensemble, utilisez Vercel CLI depuis la racine du dépôt :

```bash
npx vercel dev
```

Pour le développement séparé sans Vercel, lancez chaque application dans son dossier (`npm run dev`). Le principal est sur le port 5173 et l'Annuaire sur le port 5174. Le mode démo fonctionne sans clé API.

## 7) Vérifications après déploiement

- Ouvrez l'app > posez une question : le badge doit afficher « Mode IA (serveur) » (si `VITE_USE_PROXY=true`).
- Dans les DevTools navigateur (onglet Réseau) : la requête va vers `/api/chat` et **ne contient pas** d'en-tête `Authorization` avec votre clé.
- Dans le code source du navigateur / bundle : aucune clé `sk-`, `gsk_`, `AIza`…
- Testez une origine non autorisée : `POST /api/chat` doit renvoyer 403.
- Testez le quota : au-delà de la limite, 429.

## 8) Rotation / révocation de la clé

- **Révoquer immédiatement** si la clé a fuité (commit, capture, log, chat).
- Créer une nouvelle clé chez le fournisseur.
- Mettre à jour `LLM_API_KEY` dans Vercel > Environment Variables.
- Redéployer.
- Supprimer l'ancienne clé chez le fournisseur.

## 9) Limites connues

- La limitation de débit du proxy est **en mémoire par instance** (best-effort). Pour un quota strict global, utiliser Upstash Redis (`@upstash/ratelimit`) ou Vercel KV.
- Le mode BYOK expose la clé dans le navigateur : à réserver à un usage personnel avec clé révocable à petit budget.
- Les deux applications communiquent dans le navigateur via le chemin public `/annuaire`; aucun binding de service n'est nécessaire tant qu'aucune fonction serveur du principal n'appelle l'Annuaire.
