import { BookOpen, ExternalLink, Shield, MapPin, ArrowRight, FileCheck2 } from "lucide-react";
import { Routes, Route, Link, useLocation } from "react-router-dom";
import { useEffect, useLayoutEffect, useState } from "react";
import { RecherchePage } from "./pages/RecherchePage";

const principalSiteUrl =
  import.meta.env.VITE_DROIT_PRATIQUE_URL ||
  (import.meta.env.DEV ? "http://localhost:5173" : typeof window !== "undefined" ? window.location.origin : undefined);

function LogoMark({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label="Logo Annuaire des démarches">
      <defs>
        <linearGradient id="logoBgA" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--color-accent)" />
          <stop offset="100%" stopColor="var(--color-accent-text)" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#logoBgA)" />
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M32 14v6" stroke="var(--color-gold)" strokeWidth="2.4" />
        <path d="M20 22h24" stroke="var(--color-accent-light)" strokeWidth="2.2" />
        <path d="M32 20v26" stroke="var(--color-accent-light)" strokeWidth="2.2" />
        <path d="M23 50h18" stroke="var(--color-gold)" strokeWidth="2.6" />
        <path d="M20 22l-7 14M20 22l7 14M44 22l-7 14M44 22l7 14" stroke="color-mix(in srgb, white 75%, var(--color-accent))" strokeWidth="2" />
        <path d="M11 36c0 4 4 7 9 7s9-3 9-7H11Z" fill="var(--color-gold)" fillOpacity="0.2" stroke="var(--color-gold)" strokeWidth="1.8" />
        <path d="M35 36c0 4 4 7 9 7s9-3 9-7H35Z" fill="var(--color-gold)" fillOpacity="0.2" stroke="var(--color-gold)" strokeWidth="1.8" />
        <circle cx="32" cy="20" r="2.4" fill="var(--color-gold)" />
      </g>
    </svg>
  );
}

function Header() {
  const location = useLocation();
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const updateScrollState = () => setIsScrolled(window.scrollY > 8);
    updateScrollState();
    window.addEventListener("scroll", updateScrollState, { passive: true });
    return () => window.removeEventListener("scroll", updateScrollState);
  }, []);

  return (
    <header className={`bg-surface/95 backdrop-blur border-b border-line sticky top-0 z-20 transition-shadow duration-200 ${isScrolled ? "shadow-md" : "shadow-sm"}`}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-[72px] flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-3" aria-label="Accueil Annuaire des démarches">
          <LogoMark className="w-10 h-10 rounded-[14px] shadow-sm" />
          <div className="leading-tight">
            <div className="font-serif text-[1.2rem] font-semibold text-ink tracking-tight">Annuaire des <span className="text-accent-text">démarches</span></div>
            <div className="text-[11px] text-ink-muted tracking-wide uppercase">Site pair — Togo</div>
          </div>
        </Link>
        <nav className="hidden sm:flex items-center gap-3" aria-label="Navigation principale">
          <Link
            to="/recherche"
            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
              location.pathname === "/recherche"
                ? "bg-accent text-white"
                : "bg-surface border border-line text-ink-muted hover:bg-surface-alt hover:text-ink"
            }`}
          >
            Rechercher
          </Link>
          <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-accent-light text-accent-text border border-accent/20 text-xs font-semibold">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-emerald-400/20 motion-safe:animate-pulse" aria-hidden="true" />
            Open Agentic Web
          </span>
        </nav>
      </div>
      <div className="tricolore-bar" aria-hidden="true" />
    </header>
  );
}

function Footer() {
  return (
    <footer className="relative bg-brand-dark text-white mt-8 overflow-hidden">
      <div className="absolute inset-0 kente-overlay-dark opacity-50 pointer-events-none" aria-hidden="true" />
      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-10 grid gap-8 md:grid-cols-2">
        <div>
          <div className="flex items-center gap-3 mb-3">
            <LogoMark className="w-9 h-9" />
            <div className="font-serif text-lg font-semibold">Annuaire des démarches</div>
          </div>
        </div>
        <div className="text-sm text-white/60 md:text-right md:self-end">
          <p className="text-white/60 pt-2">© {new Date().getFullYear()} Droit Pratique Togo — projet open source.</p>
        </div>
      </div>
    </footer>
  );
}

function HomePage() {
  return (
    <>
      <main id="contenu" className="flex-1">
        <section className="relative overflow-hidden bg-gradient-to-br from-accent to-brand-dark text-white">
          <div className="absolute inset-0 kente-overlay-dark opacity-60 pointer-events-none" aria-hidden="true" />
          <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-16 lg:py-20">
            <p className="inline-flex items-center gap-2 text-sm font-semibold text-gold tracking-wide uppercase mb-5 animate-fade-in">
              <span className="w-8 h-px bg-gold" aria-hidden="true" />
              Service indépendant
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl leading-tight font-semibold max-w-3xl animate-fade-in">
              L'orientation administrative, <span className="text-gold">claire et prudente.</span>
            </h1>
            <p className="mt-6 text-lg text-white/84 max-w-2xl leading-relaxed animate-fade-in">
              Ce site pair publie un agent spécialisé dans l'orientation administrative générale au Togo. Il peut être découvert et appelé par Droit Pratique Togo après votre consentement explicite.
            </p>
            <div className="mt-8 flex flex-wrap gap-3 text-sm">
              <span className="inline-flex items-center gap-2 bg-white/10 border border-white/15 px-3 py-1.5 rounded-full"><Shield size={15} className="text-gold" aria-hidden="true" />Consentement requis</span>
              <span className="inline-flex items-center gap-2 bg-white/10 border border-white/15 px-3 py-1.5 rounded-full"><FileCheck2 size={15} className="text-gold" aria-hidden="true" />Données minimales</span>
            </div>
            <Link
              to="/recherche"
              aria-label="Rechercher une démarche"
              className="mt-6 inline-flex items-center px-6 py-3 rounded-full text-base font-semibold transition-colors bg-surface border border-line text-ink-muted hover:bg-surface-alt hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
            >
              Rechercher
            </Link>
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
          <div className="grid gap-6 md:grid-cols-3">
            <article className="bg-surface border border-line rounded-2xl p-6 shadow-sm">
              <div className="w-12 h-12 rounded-xl bg-accent-light text-accent-text flex items-center justify-center mb-4">
                <MapPin size={22} aria-hidden="true" />
              </div>
              <h2 className="font-semibold text-ink text-lg">Agent publié</h2>
              <p className="mt-2 text-sm text-ink-muted leading-relaxed">
                <strong className="text-ink">agent-demarches</strong> (front agent du réseau <code className="bg-surface-alt px-1.5 py-0.5 rounded text-xs">annuaire_demarches</code>). Rôle : orientation générale sur les démarches, documents potentiels, institutions à confirmer.
              </p>
            </article>

            <article className="bg-surface border border-line rounded-2xl p-6 shadow-sm">
              <div className="w-12 h-12 rounded-xl bg-gold-light text-gold-dark flex items-center justify-center mb-4">
                <Shield size={22} aria-hidden="true" />
              </div>
              <h2 className="font-semibold text-ink text-lg">Limites & confidentialité</h2>
              <p className="mt-2 text-sm text-ink-muted leading-relaxed">
                Informations générales uniquement. Aucune donnée privée reçue par défaut. Les compétences institutionnelles doivent être confirmées auprès des autorités officielles.
              </p>
            </article>

            <article className="bg-surface border border-line rounded-2xl p-6 shadow-sm">
              <div className="w-12 h-12 rounded-xl bg-brand-light text-brand flex items-center justify-center mb-4">
                <BookOpen size={22} aria-hidden="true" />
              </div>
              <h2 className="font-semibold text-ink text-lg">Fichiers publics</h2>
              <p className="mt-2 text-sm text-ink-muted leading-relaxed">Manifest et définition réseau publiés pour la découverte inter-agents :</p>
              <div className="mt-4 flex flex-col gap-2 text-sm">
                <a href={`${import.meta.env.BASE_URL}agent-manifest.json`} className="inline-flex items-center gap-2 text-brand hover:underline font-medium">
                  agent-manifest.json <ExternalLink size={14} aria-hidden="true" />
                </a>
                <a href={`${import.meta.env.BASE_URL}annuaire_demarches.network.json`} className="inline-flex items-center gap-2 text-brand hover:underline font-medium">
                  annuaire_demarches.network.json <ExternalLink size={14} aria-hidden="true" />
                </a>
              </div>
            </article>
          </div>

          <div className="mt-8 bg-gold-light border border-gold/25 rounded-2xl p-6 flex gap-4">
            <div className="w-10 h-10 rounded-xl bg-gold/20 text-gold-dark flex items-center justify-center shrink-0">
              <Shield size={20} aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-semibold text-ink">Avertissement</h2>
              <p className="mt-1 text-sm text-ink-muted leading-relaxed">Ce service fournit une orientation administrative générale et ne constitue pas un conseil juridique. Vérifiez toute démarche auprès de l'autorité compétente.</p>
            </div>
          </div>

          <div className="mt-8 bg-surface border border-line rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-semibold text-ink">Fait partie du réseau Droit Pratique Togo</h2>
              <p className="text-sm text-ink-muted mt-1">Un service pair appelé uniquement avec votre accord, pour des réponses plus utiles.</p>
            </div>
            {principalSiteUrl ? (
              <a
                href={principalSiteUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                Accéder à Droit Pratique Togo <ArrowRight size={16} aria-hidden="true" />
              </a>
            ) : (
              <span className="inline-flex items-center gap-2 text-sm font-medium text-accent-text">
                Réseau ouvert <ArrowRight size={16} aria-hidden="true" />
              </span>
            )}
          </div>
        </section>
      </main>
    </>
  );
}

export function App() {
  const location = useLocation();

  useLayoutEffect(() => {
    if (!location.hash) window.scrollTo(0, 0);
  }, [location.pathname]);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const hasFinePointer = window.matchMedia?.("(pointer: fine)").matches ?? false;
    if (prefersReducedMotion || !hasFinePointer) return;

    const root = document.documentElement;
    let frame = 0;
    let pointerX = 0;
    let pointerY = 0;
    const updateSpotlight = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      pointerX = event.clientX;
      pointerY = event.clientY;
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        root.style.setProperty("--cursor-x", `${pointerX}px`);
        root.style.setProperty("--cursor-y", `${pointerY}px`);
        root.classList.add("cursor-spotlight-active");
        frame = 0;
      });
    };

    window.addEventListener("pointermove", updateSpotlight, { passive: true });
    return () => {
      window.removeEventListener("pointermove", updateSpotlight);
      if (frame) window.cancelAnimationFrame(frame);
      root.classList.remove("cursor-spotlight-active");
      root.style.removeProperty("--cursor-x");
      root.style.removeProperty("--cursor-y");
    };
  }, []);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    if (prefersReducedMotion || !("IntersectionObserver" in window)) return;

    const main = document.querySelector("#contenu");
    if (!main) return;

    const revealObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-revealed");
        revealObserver.unobserve(entry.target);
      }
    }, { threshold: 0.08, rootMargin: "0px 0px -6% 0px" });
    const selector = "section, article, form";
    const observeTargets = (root: ParentNode) => {
      if (root instanceof Element && root.matches(selector)) {
        root.classList.add("scroll-reveal");
        revealObserver.observe(root);
      }
      root.querySelectorAll(selector).forEach((element) => {
        element.classList.add("scroll-reveal");
        revealObserver.observe(element);
      });
    };
    observeTargets(main);

    const mutations = new MutationObserver((records) => {
      for (const record of records) {
        record.addedNodes.forEach((node) => {
          if (node instanceof Element) observeTargets(node);
        });
      }
    });
    mutations.observe(main, { childList: true, subtree: true });

    return () => {
      mutations.disconnect();
      revealObserver.disconnect();
    };
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex flex-col bg-page text-ink">
      <a href="#contenu" className="skip-link">Aller au contenu</a>
      <div className="cursor-spotlight" aria-hidden="true" />

      <Header />

      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/recherche" element={<RecherchePage />} />
      </Routes>

      <Footer />
    </div>
  );
}

