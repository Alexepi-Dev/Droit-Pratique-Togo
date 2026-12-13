# Sources juridiques (PDF)

Ce dossier contient les PDF sources utilisés pour générer le corpus local (src/data/corpus/*.json).

## Règle absolue

- **Aucun texte juridique n'est inventé.**
- Les articles sont extraits mot pour mot du PDF (normalisation minimale des espaces/sauts de ligne).
- Toute référence ingérée est marquée **"verification_status": "to_verify"** avec **"verification_date": null**.
- Le statut **"verified"** n'est appliqué **que manuellement**, après relecture humaine contre la source officielle.

## Fichiers sources

| Fichier | Description (à confirmer) | URL officielle à confirmer | Publication |
|---|---|---|---|
| 2021-06-15-loi-adoptee-Loi-portant-nouveau-code-du-travail.pdf | Code du travail (loi adoptée, séance AN 15/06/2021) | https://legitogo.gouv.tg/ (page exacte à confirmer) | À confirmer au Journal officiel |
| CODE-SECURITE-SOCIALE-loi-AN.pdf | Loi modifiant la loi n° 2011-006 (Code de sécurité sociale), séance AN 10/11/2022 | https://legitogo.gouv.tg/ (page exacte à confirmer) | À confirmer |
| LOI-N-2021-022-INSTITUANT-ASSURANCE-MALADIE-UNIVERSELLE-EN-REPUBLIQUE-TOGOLAISE-avec-compression.pdf | Loi n° 2021-022 AMU (version complète, PDF scanné) | https://legitogo.gouv.tg/ (page exacte à confirmer) | À confirmer |
| 	og213554.pdf | Extrait Journal officiel 15 nov. 2022 (pp. 4-5) contenant modification art. 190 Code du travail (maternité) et art. 312 nouveau (cyberharcèlement) | https://legitogo.gouv.tg/ (page exacte à confirmer) | 15/11/2022 (indiqué dans le PDF) |

> ⚠️ Les URL et dates exactes doivent être confirmées par un humain sur https://legitogo.gouv.tg/ (ou autre source officielle togolaise) avant de marquer une référence comme vérifiée.

## Ingestion (PDF -> JSON)

Depuis pps/principal :

`ash
python scripts/ingest-pdf.py "sources/pdf/2021-06-15-loi-adoptee-Loi-portant-nouveau-code-du-travail.pdf" \
  --id TG-CODE-TRAVAIL-2021 \
  --title "Code du travail de la République togolaise (Loi n° 2021-012 du 18 juin 2021, texte adopté)" \
  --type code \
  --source "https://legitogo.gouv.tg/" \
  --source-note "URL exacte et date JO à confirmer avant vérification." \
  --out-dir "src/data/corpus"
`

Le script :
- extrait le texte du PDF (ou tente l'OCR si scan détecté) ;
- découpe les articles (Article ...) ;
- génère src/data/corpus/<id>.json avec erification_status: "to_verify" ;
- affiche un rapport (numéros manquants, doublons, articles suspects, pages sans article).

### OCR (PDF scanné)

Si le PDF est scanné (pas de couche texte), le script tente un OCR. Dépendances optionnelles :

`ash
pip install pytesseract pdf2image pillow
`

Et installer **Tesseract OCR** avec le pack de langue ra (Windows : installeur Tesseract + langue French).  
Si l'OCR n'est pas disponible, le JSON est quand même créé avec un source_note indiquant que l'OCR est requis.

## Vérification humaine (obligatoire avant "verified")

1. Ouvrir le JSON généré dans src/data/corpus/.
2. Relire chaque article extrait contre le PDF source / la source officielle.
3. Corriger manuellement toute erreur d'extraction si nécessaire.
4. Confirmer l'URL officielle et la date de publication.
5. **Seulement après relecture** :

`ash
python scripts/ingest-pdf.py verify TG-CODE-TRAVAIL-2021 --date 2026-12-07 --dir src/data/corpus
`

Cela met erification_status à "verified" et renseigne erification_date. Ne jamais utiliser cette commande sans relecture humaine réelle.

## Rapport d'anomalies (dernière ingestion)

- **Code du travail (TG-CODE-TRAVAIL-2021)** : 88 pages, 378 articles détectés, 1 article suspect corrigé manuellement (Article 285, texte présent dans le champ titre). À relire intégralement.
- **Loi modif. Code sécurité sociale (TG-LOI-2022-CODE-SECURITE-SOCIALE)** : 2 pages, 3 segments (Article premier / Article 40 / Article 2) — numérotation non séquentielle normale (texte modificatif). À relire.
- **Extrait JO 15/11/2022 (TG-LOI-2021-022-AMU)** : 2 pages, 2 segments extraits (art. 312 nouveau cyberharcèlement ; modification art. 190 code du travail maternité). Le nom de fichier source mentionne AMU mais le contenu extrait correspond à cet extrait JO : **à confirmer humainement**. À relire.
- **Loi AMU version complète scannée** : OCR non effectué (Tesseract/langue ra non installé dans l'environnement). **Aucun texte extrait** — ingestion bloquée jusqu'à OCR ou fourniture d'une version texte.

## Limites

- L'extraction automatique peut rater des articles, mal découper, ou altérer la mise en forme.
- Les en-têtes/pieds de page peuvent laisser des résidus.
- Les références "à vérifier" ne doivent pas être présentées comme du conseil juridique certain.
