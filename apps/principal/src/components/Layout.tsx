import { NavLink, Outlet, useLocation } from "react-router-dom";
import { Menu, X, Shield, BookOpen, MessageSquare, Network, Settings } from "lucide-react";
import { useEffect, useLayoutEffect, useState } from "react";

const nav = [
  { to: "/", label: "Accueil", icon: HomeIcon, end: true },
  { to: "/assistant", label: "Assistant juridique", icon: MessageSquare },
  { to: "/references", label: "Références juridiques", icon: BookOpen },
  { to: "/reseau", label: "Réseau d'agents", icon: Network },
  { to: "/parametres", label: "Paramètres", icon: Settings },
];

function HomeIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.8V21h14V9.8" /><path d="M9 21v-6h6v6" />
    </svg>
  );
}

function LogoMark({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <img
      src="/logo-officiel.png"
      alt="Logo officiel Droit Pratique Togo"
      className={`${className} rounded-[14px] object-cover`}
      width={64}
      height={64}
      loading="eager"
      decoding="async"
    />
  );
}

export function Layout() {
  const [open, setOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const location = useLocation();

  useLayoutEffect(() => {
    if (!location.hash) window.scrollTo(0, 0);
  }, [location.pathname]);

  useEffect(() => {
    const updateScrollState = () => setIsScrolled(window.scrollY > 8);
    updateScrollState();
    window.addEventListener("scroll", updateScrollState, { passive: true });
    return () => window.removeEventListener("scroll", updateScrollState);
  }, []);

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
      <header className={`bg-surface/95 backdrop-blur border-b border-line sticky top-0 z-30 transition-shadow duration-200 ${isScrolled ? "shadow-md" : "shadow-sm"}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-[72px] gap-4">
            <NavLink to="/" className="flex items-center gap-3 text-brand shrink-0" onClick={() => setOpen(false)}>
              <LogoMark className="w-10 h-10 shadow-sm rounded-[14px]" />
              <div className="leading-tight">
                <div className="font-serif text-[1.2rem] font-semibold text-ink tracking-tight">Droit Pratique <span className="text-brand">Togo</span></div>
                <div className="text-[11px] text-ink-muted tracking-wide uppercase">Réseau juridique ouvert</div>
              </div>
            </NavLink>

            <nav className="hidden lg:flex items-center gap-1" aria-label="Navigation principale">
              {nav.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-150 ${
                      isActive
                        ? "bg-brand-light text-brand"
                        : "text-ink-muted hover:text-ink hover:bg-surface-alt"
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>

            <button
              className="lg:hidden p-2 rounded-lg border border-line text-ink-muted hover:bg-surface-alt"
              aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
            >
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {open && (
          <nav className="lg:hidden border-t border-line bg-surface px-4 py-3" aria-label="Navigation mobile">
            <div className="flex flex-col gap-1">
              {nav.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                        isActive ? "bg-brand-light text-brand" : "text-ink-muted hover:bg-surface-alt"
                      }`
                    }
                  >
                    <Icon size={18} />
                    {item.label}
                  </NavLink>
                );
              })}
            </div>
          </nav>
        )}
        <div className="tricolore-bar" aria-hidden="true" />
      </header>

      <div className="bg-gold-light/70 border-b border-gold/25 text-ink">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 text-sm flex gap-2 items-start sm:items-center">
          <Shield size={16} className="text-gold-dark shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
          <p>
            <span className="font-semibold">Information générale uniquement.</span>{" "}
            <span className="text-ink-muted">Ce service n'est pas un cabinet d'avocats et ne remplace pas une consultation juridique. Les références affichées doivent être vérifiées.</span>
          </p>
        </div>
      </div>

      <main id="contenu" className="flex-1">
        <Outlet />
      </main>

      <footer className="relative bg-brand-dark text-white mt-16 overflow-hidden">
        <div className="absolute inset-0 kente-overlay-dark opacity-60 pointer-events-none" aria-hidden="true" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-12 grid gap-8 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-3 mb-3">
              <LogoMark className="w-9 h-9" />
              <div className="font-serif text-lg font-semibold">Droit Pratique Togo</div>
            </div>
            <p className="text-sm text-white/78 leading-relaxed">
              Un projet open source pour rendre l'information juridique plus accessible, avec des sources visibles et un réseau d'agents interopérables.
            </p>
          </div>
          <div>
            <div className="font-semibold mb-3 text-gold">Limites importantes</div>
            <ul className="text-sm text-white/78 space-y-2 list-disc pl-5">
              <li>Information juridique générale, pas un conseil personnalisé.</li>
              <li>Les textes officiels cités doivent être vérifiés dans la source.</li>
              <li>Les brouillons de lettres sont des aides à adapter.</li>
            </ul>
          </div>
          <div>
            <div className="font-semibold mb-3 text-gold">Confidentialité</div>
            <ul className="text-sm text-white/78 space-y-2 list-disc pl-5">
              <li>Aucun stockage automatique de vos conversations.</li>
              <li>En mode BYOK, votre clé reste dans votre navigateur ; en mode serveur, elle reste côté serveur.</li>
              <li>Aucun contact d'un site pair sans votre consentement.</li>
            </ul>
          </div>
        </div>
        <div className="relative border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 text-xs text-white/60 flex flex-col sm:flex-row gap-2 justify-between">
            <span>© {new Date().getFullYear()} Droit Pratique Togo — projet open source.</span>
            <span>Open Agentic Web Challenge 2027</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

