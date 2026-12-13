# Partie 2 — Site pair : Annuaire des démarches (`apps/annuaire`) & liaison inter-sites

Ce document explique le rôle, la structure et l'intégration du second site du projet, **Annuaire des démarches — Togo** (`apps/annuaire/`), ainsi que le script de liaison `scripts/set-peer-origin.mjs`.

---

## 1. Rôle dans le projet

`apps/annuaire` constitue un **service web indépendant déployé sur une origine distincte** de `apps/principal`.  
Dans le cadre du modèle **Open Agentic Web**, il démontre l'interopérabilité entre deux sites autonomes :
- il publie son propre manifeste (`agent-manifest.json`) et sa propre définition de réseau (`annuaire_demarches.network.json`) ;
- il expose l'agent spécialisé **`agent-demarches`**, dédié à l'orientation administrative générale au Togo (étapes prudentes, documents potentiellement utiles, institutions à confirmer) ;
- il ne contacte aucun autre pair (`peer_policy.mode: "closed"`) et ne reçoit de `apps/principal` que la question minimale (`160` caractères max) après consentement explicite de l'utilisateur.

---

## 2. Pile technique et configuration

- **Frontend** : React 19, TypeScript, Vite (`port 5174` en dev, `4174` en preview), Tailwind CSS v4, `lucide-react`.
- **Déploiement** : site 100 % statique (aucune fonction serverless ni variable secrète).
- **CORS public** :
  - `vite.config.ts` active `cors: true` et `Access-Control-Allow-Origin: *` pour les tests locaux inter-origines depuis `localhost:5173`.
  - `vercel.json` ajoute `Access-Control-Allow-Origin: *` (`GET, OPTIONS`, cache `300 s`) sur `/agent-manifest.json` et `/(.*).network.json`.
- **Variable d'environnement** (`.env.example`) :
  - `VITE_DROIT_PRATIQUE_URL` : URL du site principal affichée sur le bouton de retour (par défaut `http://localhost:5173` en développement).

---

## 3. Structure de l'application (`src/` et `public/`)

### a) Interface web (`src/App.tsx`, `src/index.css`, `index.html`)
`src/App.tsx` présente une page d'information citoyenne et technique structurée en 4 zones :
1. **En-tête** : logo SVG `LogoMark`, titre *Annuaire des démarches — Site pair — Togo*, badge *Open Agentic Web* et barre tricolore.
2. **Section héro** : explication du service indépendant et rappel des garanties (*Consentement requis*, *Données minimales*).
3. **Cartes de transparence** :
   - *Agent publié* (`agent-demarches` du réseau `annuaire_demarches`) ;
   - *Limites & confidentialité* (informations générales uniquement, compétences institutionnelles à confirmer) ;
   - *Fichiers publics* (liens directs vers `/agent-manifest.json` et `/annuaire_demarches.network.json`).
4. **Avertissement & lien réseau** : encart de prudence juridique et carte de redirection vers `VITE_DROIT_PRATIQUE_URL` lorsque configurée.

### b) Fichiers Open Agentic Web (`public/`)
- **`public/agent-manifest.json`** :
  - Déclare la marque (`Annuaire des démarches — Togo`) et le réseau `annuaire_demarches` (`front_man: "agent-demarches"`).
  - Fournit des exemples de requêtes (`sample_queries`) sur le salaire impayé et les documents de réclamation.
  - Indique `deployment.mode: "static"`, `agent_mcp.available: false` (*Bundle statique MVP*) et `peer_policy.mode: "closed"`.
- **`public/annuaire_demarches.network.json`** :
  - Définit l'agent `agent-demarches` (`max_steps: 4`, `tools: []`) avec ses paramètres JSON Schema (`request: string`) et ses instructions de prudence (*ne jamais inventer une compétence certaine, une adresse ou un délai sans source vérifiée*).
  - Définit `commondefs.replacement_strings.disclaimer`.

---

## 4. Comment les deux parties communiquent

La communication entre `apps/principal` et `apps/annuaire` se déroule entièrement côté navigateur (sans partager ni clé API, ni historique complet) :

1. **Vérification de disponibilité (`apps/principal/src/pages/NetworkPage.tsx`)** :
   - La page *Réseau d'agents* interroge `${peerOrigin}/agent-manifest.json` pour afficher si le pair est accessible ou indisponible.
2. **Découverte et consentement (`apps/principal/src/lib/runtime.ts` → `maybeCallPeer`)** :
   - Avant tout appel, le site principal lit `${peerOrigin}/agent-manifest.json` pour afficher le nom et les capacités du pair.
   - L'interface (`AssistantPage.tsx`) ouvre une modale de consentement montrant l'origine du pair, la finalité et l'extrait minimal envoyé (`request.slice(0, 160)`).
3. **Exécution après accord** :
   - Le runtime charge `${peerOrigin}/agent-manifest.json` puis le fichier réseau référencé (`annuaire_demarches.network.json`).
   - En **mode serveur**, il appelle `/api/chat` côté principal avec les instructions de `agent-demarches` et la question minimale.
   - En **mode démo**, il exécute `localPeerAnswer(minimal)` en local.
4. **Configuration de l'origine en production (`scripts/set-peer-origin.mjs`)** :
   - Après le déploiement de `apps/annuaire` sur Vercel, ce script Node.js remplace automatiquement l'origine par défaut (`http://localhost:5174` / `REPLACE_WITH_ANNUAIRE_ORIGIN`) dans `apps/principal/public/agent-manifest.json` et `apps/principal/public/droit_pratique_togo.network.json`.

---

## 5. Piste d'évolution

Les limites actuelles de `apps/annuaire` (absence de corpus propre de démarches/institutions, interface purement statique, tests manquants) et la feuille de route détaillée sont documentées dans [PLAN_AMELIORATION.md](./PLAN_AMELIORATION.md).
