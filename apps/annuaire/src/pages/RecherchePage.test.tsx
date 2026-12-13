import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { RecherchePage } from "./RecherchePage";

describe("page de recherche des démarches", () => {
  it("permet d'afficher plus de dix résultats", () => {
    render(
      <MemoryRouter initialEntries={["/recherche?q=travail"]}>
        <RecherchePage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Voir plus" }));

    expect(screen.getByRole("button", { name: "Réduire" })).toBeTruthy();
  });

  it("présente la validation professionnelle sans créer de lien officiel", () => {
    render(
      <MemoryRouter initialEntries={["/recherche?q=inspection"]}>
        <RecherchePage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: /Préparer une saisine de l'Inspection/ }));

    expect(screen.getByText(/Validation professionnelle signalée par l'utilisateur/)).toBeTruthy();
    expect(screen.queryByRole("link", { name: /Consulter la source/ })).toBeNull();
    expect(screen.getByText(/Avertissement permanent/)).toBeTruthy();
  });

  it("affiche les tableaux de preuves avec leur statut de vérification", () => {
    render(
      <MemoryRouter initialEntries={["/recherche?q=patron ne paie pas"]}>
        <RecherchePage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: /Réclamation écrite pour salaire impayé/ }));

    expect(screen.getByRole("heading", { name: /Catégories de preuves citées.*Vérifié/ })).toBeTruthy();
    expect(screen.getByRole("cell", { name: /Lien de subordination et embauche/ })).toBeTruthy();
  });
});
