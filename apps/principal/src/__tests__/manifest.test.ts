import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

describe("manifest et réseau (conformité MVP de base)", () => {
  const base = path.resolve(__dirname, "../../public");
  const manifest = JSON.parse(fs.readFileSync(path.join(base, "agent-manifest.json"), "utf-8"));
  const network = JSON.parse(fs.readFileSync(path.join(base, "droit_pratique_togo.network.json"), "utf-8"));

  it("manifest a les champs requis", () => {
    expect(manifest.networks).toBeInstanceOf(Array);
    const net = manifest.networks[0];
    expect(net.name).toBe("droit_pratique_togo");
    expect(net.front_man).toBe("accueil");
    expect(net.hocon).toContain("droit_pratique_togo.network.json");
  });

  it("manifest déclare une politique de pair fermée et des peers autorisés", () => {
    expect(manifest.peer_policy.mode).toBe("closed");
    expect(manifest.allowed_peers.length).toBeGreaterThan(0);
    expect(new Set(manifest.allowed_peers).size).toBe(manifest.allowed_peers.length);
    expect(manifest.allowed_peers).toContain("https://droit-pratique-togo.vercel.app");
  });

  it("network contient les agents attendus avec schémas", () => {
    const names = network.tools.map((t: any) => t.name);
    expect(names).toContain("accueil");
    expect(names).toContain("agent-travail");
    expect(names).toContain("agent-famille");
    for (const t of network.tools) {
      expect(t.function.description.length).toBeGreaterThan(10);
      expect(t.function.parameters.type).toBe("object");
      expect(typeof t.instructions).toBe("string");
      expect(Array.isArray(t.tools)).toBe(true);
    }
  });

  it("l'agent accueil référence le chemin public du pair démarches", () => {
    const accueil = network.tools.find((t: any) => t.name === "accueil");
    expect(accueil.tools).toContain("/annuaire");
  });

  it("aucun secret n'est présent dans les fichiers publics", () => {
    const m = JSON.stringify(manifest);
    const n = JSON.stringify(network);
    expect(m).not.toMatch(/sk-|api_key|Bearer /i);
    expect(n).not.toMatch(/sk-|api_key|Bearer /i);
  });
});
