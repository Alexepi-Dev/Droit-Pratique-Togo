import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";

afterEach(() => vi.restoreAllMocks());

describe("accueil de l'annuaire", () => {
  it("propose un accès direct à la recherche des démarches", () => {
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>,
    );

    const searchLink = screen.getByRole("link", { name: "Rechercher une démarche" });
    expect(searchLink.getAttribute("href")).toBe("/recherche");

    fireEvent.click(searchLink);

    expect(screen.getByRole("heading", { name: "Trouver une démarche" })).toBeTruthy();
    expect(scrollTo).toHaveBeenLastCalledWith(0, 0);
  });
});
