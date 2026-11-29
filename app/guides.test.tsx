import { afterEach, describe, expect, test } from "bun:test";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { existsSync } from "node:fs";
import userEvent from "@testing-library/user-event";

import ComorbiditiesPage from "./comorbilidades/page";
import DiagnosisPage from "./diagnostico/page";
import TreatmentsPage from "./tratamientos/page";

afterEach(() => {
  window.history.replaceState(null, "", "/");
});

describe.each([
  ["DiagnosisPage", DiagnosisPage, "Cómo se diagnostica el TDAH"],
  ["TreatmentsPage", TreatmentsPage, "Tratamientos para TDAH"],
  ["ComorbiditiesPage", ComorbiditiesPage, "TDAH y comorbilidades"],
])("%s", (_, Page, title) => {
  test("walks through every step to the final actions", async () => {
    const user = userEvent.setup();
    render(<Page />);

    expect(screen.getByRole("heading", { level: 1, name: title })).toBeDefined();
    const steps = screen.getAllByRole("button").filter((b) => b.closest("nav ol"));
    for (let i = 1; i < steps.length; i++) {
      await user.click(screen.getByRole("button", { name: /Siguiente/ }));
      expect(steps[i].getAttribute("aria-current")).toBe("step");
    }

    expect(screen.queryByRole("button", { name: /Siguiente/ })).toBeNull();
    expect(screen.getAllByRole("link").some((link) => link.getAttribute("href")?.startsWith("/"))).toBe(true);
    expect(screen.getByText(/\d+ documentos?/)).toBeDefined();
  });
});

test("shows only the chosen treatment section and links to the next actions", () => {
  render(<TreatmentsPage />);
  const navigator = within(screen.getByRole("navigation", { name: "Pasos de la guía" }));
  const article = within(screen.getByRole("article"));
  const sections = [
    ["Panorama", /enfoque.*multimodal/i],
    ["Medicación", /manejo de efectos adversos/i],
    ["Terapia", /componentes.*programa de TCC/i],
    ["Rutina", /higiene del sueño/i],
  ] as const;

  for (const [step, heading] of sections) {
    fireEvent.click(navigator.getByRole("button", { name: step }));
    expect(article.getByRole("heading", { level: 2, name: step }).textContent).toBe(step);
    expect(article.getByRole("heading", { name: heading }).textContent).toMatch(heading);
    expect(article.getByRole("heading", { level: 2 }).parentElement?.querySelector("p")?.textContent).toMatch(/\S/);
    for (const [other, hiddenHeading] of sections) {
      if (other !== step) {
        expect(Boolean(article.queryByRole("heading", { name: hiddenHeading }))).toBe(false);
      }
    }
  }

  expect(article.getByRole("link", { name: "Buscar especialistas" }).getAttribute("href")).toBe("/especialistas");
  expect(article.getByRole("link", { name: "Ver precios" }).getAttribute("href")).toBe("/precios");
});

test("links the four treatment references to bundled publications", () => {
  render(<TreatmentsPage />);
  const documents = screen.getAllByRole("link", { name: "Ver documento" });
  const hrefs = documents.map((link) => link.getAttribute("href"));
  expect(hrefs).toEqual([
    "/primer-consenso-argentino-tdah-3.pdf",
    "/primer-consenso-argentino-tdah-2.pdf",
    "/adhd-2.0.pdf",
    "/caddra-adhd-medication-chart-2026.pdf",
  ]);
  for (const href of hrefs) {
    expect(existsSync(new URL(`../public${href}`, import.meta.url))).toBe(true);
  }
});
