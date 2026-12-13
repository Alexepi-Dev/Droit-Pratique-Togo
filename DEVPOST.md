# Texte Devpost (brouillon)

## Nom du projet
Droit Pratique Togo — Réseau juridique ouvert

## Accroche
Un réseau d'agents web interopérables qui aide les citoyens togolais à comprendre une démarche juridique générale, avec des sources citées et un contrôle total sur leurs données.

## Le problème
L'information juridique est souvent difficile d'accès : langage complexe, sources dispersées, démarches peu lisibles. Les citoyens ont besoin d'une orientation générale fiable, transparente sur ses sources et ses limites.

## La solution
Droit Pratique Togo est une application web statique (React + TypeScript) qui publie un réseau d'agents conforme au modèle Open Agentic Web (manifest + définition réseau JSON data-only).

L'utilisateur pose une question en langage naturel. L'agent **Accueil** identifie le domaine et délègue à l'agent **Travail**, qui recherche dans un corpus local via l'action `search_legal_corpus` avant de répondre. Les références (source, extrait, statut de vérification) sont affichées.

Pour les démarches, le site principal peut découvrir un **site pair indépendant** ("Annuaire des démarches") qui publie son propre réseau. Avant tout appel, l'interface affiche l'origine, les capacités et les données transmises, puis demande un consentement explicite. Seule la question minimale est transmise ; jamais la clé API ni le récit complet.

## Fonctionnalités clés
- Réseau d'agents : `accueil` (front), `agent-travail`, `agent-famille` (prévu), `agent-demarches` (site pair).
- Recherche juridique locale déterministe (sans clé API).
- Corpus JSON avec métadonnées de provenance et statut de vérification (pas d'article inventé).
- Brouillon de lettre généré localement (modifiable/copiable/téléchargeable), avec avertissement.
- BYOK optionnel (clé navigateur, fournisseur OpenAI-compatible) + avertissement sécurité.
- Limites d'exécution (profondeur, appels, durée, retries) et arrêt manuel.
- Mode démo sans clé API.

## Conformité Open Agentic Web / interopérabilité
- `agent-manifest.json` public pour chaque site.
- Définitions réseau JSON data-only (`*.network.json`) avec agents, instructions, schémas, tools.
- Découverte du pair par manifeste + réseau, consentement utilisateur, politique `allowed_peers` fermée.
- Exécution côté navigateur, pas de backend requis pour le MVP.

## Vie privée et sécurité
- Aucune collecte serveur (app statique).
- Pas de stockage automatique des conversations.
- Clé BYOK utilisée uniquement vers le fournisseur choisi ; jamais envoyée au pair.
- Avertissement clair : information générale, pas un conseil juridique.

## Technologies
React, TypeScript, Vite, Tailwind CSS, Lucide, JSON, Vitest.

## Ce que j'ai appris / suite
- Étendre le corpus avec des textes togolais officiellement vérifiés.
- Ajouter une recherche sémantique locale optionnelle.
- Connecter d'autres sites pairs (famille, logement, procédures).
