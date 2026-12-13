import { useState, useMemo, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, ChevronDown, ChevronUp, Shield, AlertCircle, ExternalLink, FileText, CheckCircle2, Clock } from "lucide-react";
import { searchDemarches } from "../lib/search";
import type { Demarche } from "../lib/types";

const STATUS_LABELS: Record<Demarche["statut"], { label: string; className: string; icon: React.ReactNode }> = {
  verified: { label: "Vérifié", className: "bg-status-ok-bg text-status-ok border-status-ok/20", icon: <CheckCircle2 size={12} aria-hidden="true" /> },
  to_verify: { label: "À vérifier", className: "bg-status-warn-bg text-status-warn border-status-warn/20", icon: <Clock size={12} aria-hidden="true" /> },
  demo: { label: "Démo fictif", className: "bg-status-error-bg text-status-error border-status-error/20", icon: <AlertCircle size={12} aria-hidden="true" /> },
};

export function RecherchePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);

  // Synchroniser avec l'URL
  useEffect(() => {
    setQuery(searchParams.get("q") ?? "");
  }, [searchParams]);

  const allResults = useMemo(() => {
    if (!query.trim()) return [];
    return searchDemarches(query, 50);
  }, [query]);
  const results = showAll ? allResults : allResults.slice(0, 10);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    if (q) {
      setSearchParams({ q }, { replace: true });
      setSelectedId(null);
    }
  }

  function clearSearch() {
    setQuery("");
    setSearchParams({}, { replace: true });
    setSelectedId(null);
  }

  return (
    <main id="contenu" className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 py-10">
        <div className="mb-8">
          <p className="text-sm font-semibold text-accent-text uppercase tracking-wide mb-2">Recherche</p>
          <h1 className="font-serif text-3xl sm:text-4xl text-ink">Trouver une démarche</h1>
          <p className="mt-2 text-ink-muted leading-relaxed">
            Saisissez un mot-clé (ex: salaire, licenciement, certificat, AMU, inspection). Les résultats sont classés par pertinence et fiabilité.
          </p>
        </div>

        <form onSubmit={handleSearch} className="mb-8 bg-surface border border-line rounded-2xl p-5 shadow-sm" role="search" aria-label="Recherche de démarches">
          <div className="flex gap-3">
            <label htmlFor="recherche" className="sr-only">Votre recherche</label>
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted" size={20} aria-hidden="true" />
              <input
                id="recherche"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ex: salaire impayé, licenciement, certificat de travail, AMU..."
                className="w-full pl-12 pr-4 py-3.5 rounded-xl border border-line bg-surface text-sm focus:outline-none focus:ring-2 focus:ring-gold/40 focus:border-brand"
                autoComplete="off"
                autoFocus
              />
              {query && (
                <button
                  type="button"
                  onClick={clearSearch}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
                  aria-label="Effacer la recherche"
                >
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M18 6L6 18M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>
            <button type="submit" className="px-6 py-3.5 rounded-xl bg-accent text-white text-sm font-semibold hover:bg-accent/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
              Rechercher
            </button>
          </div>
        </form>

        {query && (
          <div className="mb-6 flex items-center justify-between gap-4 flex-wrap text-sm text-ink-muted">
            <span>{allResults.length} résultat(s) pour « <strong className="text-ink">{query}</strong> »</span>
            {allResults.length > 10 && (
              <button
                onClick={() => setShowAll(!showAll)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-line bg-surface text-ink-muted hover:bg-surface-alt hover:text-ink transition-colors"
              >
                {showAll ? <ChevronUp size={14} aria-hidden="true" /> : <ChevronDown size={14} aria-hidden="true" />}
                {showAll ? "Réduire" : "Voir plus"}
              </button>
            )}
          </div>
        )}

        {!query ? (
          <section className="bg-surface border border-line rounded-2xl p-8 shadow-sm text-center" aria-labelledby="suggestions-title">
            <h2 id="suggestions-title" className="font-semibold text-ink text-lg mb-4">Suggestions de recherche</h2>
            <p className="text-ink-muted mb-6 max-w-xl mx-auto">Tapez un mot-clé ci-dessus ou cliquez sur un thème ci-dessous pour explorer les démarches disponibles.</p>
            <div className="flex flex-wrap justify-center gap-3">
              {["salaire", "licenciement", "certificat", "bulletins", "inspection", "AMU", "CNSS", "démission", "solde", "heures supplémentaires"].map((kw) => (
                <button
                  key={kw}
                  onClick={() => { setQuery(kw); setSearchParams({ q: kw }, { replace: true }); }}
                  className="px-4 py-2 rounded-full border border-line bg-surface text-sm text-ink-muted hover:bg-surface-alt hover:text-ink hover:border-brand/25 transition-colors"
                >
                  {kw}
                </button>
              ))}
            </div>
          </section>
        ) : results.length === 0 ? (
          <section className="bg-surface border border-line rounded-2xl p-8 shadow-sm text-center" aria-labelledby="no-results-title">
            <h2 id="no-results-title" className="font-semibold text-ink text-lg mb-2">Aucun résultat</h2>
            <p className="text-ink-muted mb-4">Aucune démarche ne correspond à « <strong className="text-ink">{query}</strong> ».</p>
            <div className="flex flex-wrap justify-center gap-3">
              {["salaire", "licenciement", "certificat", "AMU", "inspection"].map((kw) => (
                <button
                  key={kw}
                  onClick={() => { setQuery(kw); setSearchParams({ q: kw }, { replace: true }); }}
                  className="px-4 py-2 rounded-full border border-line bg-surface text-sm text-ink-muted hover:bg-surface-alt hover:text-ink hover:border-brand/25 transition-colors"
                >
                  Essayer : {kw}
                </button>
              ))}
            </div>
          </section>
        ) : (
          <section aria-labelledby="results-title" className="space-y-4">
            <h2 id="results-title" className="sr-only">Résultats de la recherche</h2>
            <ul className="space-y-3" role="list">
              {results.map((hit, _index) => (
                <li key={hit.demarche.id} className="bg-surface border border-line rounded-2xl overflow-hidden shadow-sm transition-shadow hover:shadow-md">
                  <button
                    onClick={() => setSelectedId(selectedId === hit.demarche.id ? null : hit.demarche.id)}
                    className="w-full p-5 text-left flex items-start gap-4"
                    aria-expanded={selectedId === hit.demarche.id}
                    aria-controls={`detail-${hit.demarche.id}`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-accent-light text-accent-text flex items-center justify-center shrink-0" aria-hidden="true">
                      <FileText size={20} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <h3 className="font-semibold text-ink truncate">{hit.demarche.titre}</h3>
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${STATUS_LABELS[hit.demarche.statut].className}`}>
                          {STATUS_LABELS[hit.demarche.statut].icon}
                          {STATUS_LABELS[hit.demarche.statut].label}
                        </span>
                      </div>
                      <p className="text-sm text-ink-muted line-clamp-2">{hit.demarche.resume}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-ink-subtle">
                        <span className="inline-flex items-center gap-1">
                          <Shield size={12} aria-hidden="true" />
                          {hit.demarche.institution}
                        </span>
                        {hit.demarche.source.date_verification && (
                          <span className="inline-flex items-center gap-1">
                            <Clock size={12} aria-hidden="true" />
                            Vérifié le {hit.demarche.source.date_verification}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 text-gold">
                          Score : {hit.score}
                        </span>
                      </div>
                    </div>
                    <div className="shrink-0 text-ink-muted">
                      {selectedId === hit.demarche.id ? <ChevronUp size={20} aria-hidden="true" /> : <ChevronDown size={20} aria-hidden="true" />}
                    </div>
                  </button>

                  {selectedId === hit.demarche.id && (
                    <div id={`detail-${hit.demarche.id}`} className="border-t border-line bg-surface-alt/40 p-5 animate-fade-in" role="region" aria-labelledby={`detail-title-${hit.demarche.id}`}>
                      <h4 id={`detail-title-${hit.demarche.id}`} className="font-semibold text-ink mb-4">Détails de la démarche</h4>

                      <div className="grid gap-4 md:grid-cols-2">
                        <div>
                          <h5 className="font-medium text-ink mb-2 flex items-center gap-2">
                            <FileText size={16} className="text-accent" aria-hidden="true" />
                            Étapes
                          </h5>
                          <ol className="space-y-2 text-sm text-ink-muted">
                            {hit.demarche.etapes.map((etape, i) => (
                              <li key={i} className="flex gap-2">
                                <span className="w-5 h-5 rounded-full bg-accent-light text-accent-text text-xs font-medium flex items-center justify-center shrink-0">{i + 1}</span>
                                <span>{etape}</span>
                              </li>
                            ))}
                          </ol>
                        </div>

                        <div>
                          <h5 className="font-medium text-ink mb-2 flex items-center gap-2">
                            <Shield size={16} className="text-accent" aria-hidden="true" />
                            Documents potentiellement nécessaires
                          </h5>
                          {hit.demarche.documents.length > 0 ? (
                            <ul className="space-y-1.5 text-sm text-ink-muted">
                              {hit.demarche.documents.map((doc, i) => (
                                <li key={i} className="flex gap-2">
                                  <span className="w-4 h-4 rounded bg-gold-light text-gold-dark text-[10px] font-medium flex items-center justify-center shrink-0 mt-0.5">{i + 1}</span>
                                  <span>{doc}</span>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-sm text-ink-muted">Le guide ne précise pas de liste de documents pour cette démarche.</p>
                          )}
                        </div>
                      </div>

                      {hit.demarche.preuves.length > 0 && (
                        <section className="mt-5">
                          <h5 className="font-medium text-ink mb-2">Preuves mentionnées dans le guide</h5>
                          <ul className="list-disc pl-5 space-y-1 text-sm text-ink-muted">
                            {hit.demarche.preuves.map((preuve) => <li key={preuve}>{preuve}</li>)}
                          </ul>
                        </section>
                      )}

                      {hit.demarche.recours.length > 0 && (
                        <section className="mt-5">
                          <h5 className="font-medium text-ink mb-2">Ordre des démarches cité dans le guide</h5>
                          <ol className="list-decimal pl-5 space-y-1 text-sm text-ink-muted">
                            {hit.demarche.recours.map((recours) => <li key={recours}>{recours}</li>)}
                          </ol>
                        </section>
                      )}

                      {hit.demarche.base_legale.length > 0 && (
                        <section className="mt-5">
                          <h5 className="font-medium text-ink mb-2">Références légales citées</h5>
                          <ul className="space-y-2 text-sm text-ink-muted">
                            {hit.demarche.base_legale.map((reference) => (
                              <li key={`${reference.texte}-${reference.articles.join("-")}`} className="flex flex-wrap items-center gap-2">
                                <span>{reference.texte}{reference.articles.length > 0 ? `, art. ${reference.articles.join(", ")}` : ""}</span>
                                <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${STATUS_LABELS[reference.statut].className}`}>
                                  {STATUS_LABELS[reference.statut].label}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </section>
                      )}

                      {hit.demarche.delais.length > 0 && (
                        <section className="mt-5">
                          <h5 className="font-medium text-ink mb-2">Délais et chiffres vérifiés</h5>
                          <ul className="space-y-2 text-sm text-ink-muted">
                            {hit.demarche.delais.map((delai) => (
                              <li key={`${delai.libelle}-${delai.valeur}`} className="rounded-lg border border-line bg-surface p-3">
                                <strong className="text-ink">{delai.libelle} :</strong> {delai.valeur}
                                {delai.reference && <span> ({delai.reference})</span>}
                              </li>
                            ))}
                          </ul>
                        </section>
                      )}

                      {hit.demarche.tableaux?.map((tableau) => (
                        <section key={tableau.titre} className="mt-5">
                          <h5 className="font-medium text-ink mb-2">{tableau.titre} — Vérifié</h5>
                          <div className="overflow-x-auto rounded-xl border border-line">
                            <table className="w-full min-w-[480px] text-sm text-left">
                              <thead className="bg-surface text-ink">
                                <tr>
                                  {tableau.colonnes.map((colonne) => <th key={colonne} scope="col" className="px-3 py-2 font-semibold">{colonne}</th>)}
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-line bg-surface-alt/40 text-ink-muted">
                                {tableau.lignes.map((ligne, index) => (
                                  <tr key={`${tableau.titre}-${index}`}>
                                    {ligne.map((cellule, cellIndex) => <td key={`${index}-${cellIndex}`} className="px-3 py-2 align-top">{cellule}</td>)}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </section>
                      ))}

                      {hit.demarche.modele_lettre && (
                        <p className="mt-5 text-sm text-ink-muted">
                          Modèle {hit.demarche.modele_lettre} mentionné dans le guide ; le texte du modèle n'est pas reproduit ici.
                        </p>
                      )}

                      <div className="mt-4 p-4 bg-gold-light border border-gold/25 rounded-xl">
                        <div className="flex items-start gap-3">
                          <AlertCircle size={18} className="text-gold-dark shrink-0 mt-0.5" aria-hidden="true" />
                          <div className="text-sm text-gold-dark leading-relaxed">
                            {hit.demarche.lieu_a_confirmer && (
                              <p>La compétence institutionnelle et le lieu exact doivent être confirmés auprès de l'autorité officielle compétente.</p>
                            )}
                            <br />
                            <br />
                            <strong>Statut de la source : </strong>
                            {hit.demarche.statut === "verified" && (
                              <>
                                {hit.demarche.source.validation_note} Source documentaire : {hit.demarche.source.intitule}
                                {hit.demarche.source.url && (
                                  <a href={hit.demarche.source.url} target="_blank" rel="noreferrer" className="ml-2 underline hover:text-gold">
                                    <ExternalLink size={14} aria-hidden="true" /> Consulter la source
                                  </a>
                                )}
                              </>
                            )}
                            {hit.demarche.statut === "to_verify" && (
                              <>
                                Source documentaire : {hit.demarche.source.intitule}
                                {hit.demarche.source.pages && ` (${hit.demarche.source.pages})`}.
                                Aucune date de vérification officielle n'est disponible pour cette fiche.
                              </>
                            )}
                            {hit.demarche.statut === "demo" && (
                              <>
                                <span className="text-status-error">[DÉMO FICTIF]</span> Cette fiche contient des données d'exemple non sourcées officiellement. Ne pas utiliser pour une démarche réelle.
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 pt-4 border-t border-line/50 flex flex-wrap items-center gap-3 text-xs text-ink-muted">
                        <span className="inline-flex items-center gap-1">
                          <Clock size={12} aria-hidden="true" />
                          ID : {hit.demarche.id}
                        </span>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="mt-10 p-6 bg-gold-light border border-gold/25 rounded-2xl">
          <div className="flex items-start gap-3">
            <AlertCircle size={20} className="text-gold-dark shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-sm text-gold-dark leading-relaxed">
              <strong className="text-ink">Avertissement permanent :</strong> Ce service fournit une orientation administrative générale et ne constitue pas un conseil juridique personnalisé.
              Les procédures, compétences institutionnelles, délais et pièces exactes doivent être confirmés auprès des autorités officielles togolaises compétentes
              (Inspection du travail, CNSS, INAM, tribunaux, etc.) avant tout déplacement ou envoi de dossier.
            </div>
          </div>
        </div>
      </main>
  );
}