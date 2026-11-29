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
  ["DiagnosisPage", DiagnosisPage, "Cómo se diagnostica el TDAH", 4],
  ["TreatmentsPage", TreatmentsPage, "Tratamientos para TDAH", 4],
  ["ComorbiditiesPage", ComorbiditiesPage, "TDAH y comorbilidades", 5],
])("%s", (_, Page, title, stepCount) => {
  test("walks through every step to the final actions", async () => {
    const user = userEvent.setup();
    render(<Page />);

    expect(screen.getByRole("heading", { level: 1, name: title })).toBeDefined();
    const navigation = within(screen.getByRole("navigation", { name: "Pasos de la guía" }));
    const steps = navigation.queryAllByRole("button");
    expect(steps.length).toBe(stepCount);
    for (let i = 1; i < steps.length; i++) {
      await user.click(screen.getByRole("button", { name: /Siguiente/ }));
      expect(steps[i].getAttribute("aria-current")).toBe("step");
    }

    expect(screen.queryAllByRole("button", { name: /Siguiente/ }).length).toBe(0);
    expect(screen.getAllByRole("link").some((link) => link.getAttribute("href")?.startsWith("/"))).toBe(true);
    expect(screen.getByText(/\d+ documentos?/)).toBeDefined();
  });
});

describe.each([
  {
    name: "Treatments",
    Page: TreatmentsPage,
    sections: [
      ["Panorama", /enfoque.*multimodal/i],
      ["Medicación", /manejo de efectos adversos/i],
      ["Terapia", /componentes.*programa de TCC/i],
      ["Rutina", /higiene del sueño/i],
    ],
    next: ["Ver precios", "/precios"],
    documents: [
      "/primer-consenso-argentino-tdah-3.pdf",
      "/primer-consenso-argentino-tdah-2.pdf",
      "/adhd-2.0.pdf",
      "/caddra-adhd-medication-chart-2026.pdf",
    ],
  },
  {
    name: "Diagnosis",
    Page: DiagnosisPage,
    sections: [
      ["Autoevaluación", /desatención y disfunción ejecutiva/i],
      ["Evaluación clínica", /entrevistas estructuradas/i],
      ["Preparar consulta", /antecedentes escolares/i],
      ["Después", /salir de la invisibilidad/i],
    ],
    next: ["Ver tratamientos", "/tratamientos"],
    documents: [
      "/international-consensus-208-conclusions.pdf",
      "/primer-consenso-argentino-tdah-1.pdf",
      "/primer-consenso-argentino-tdah-2.pdf",
      "/primer-consenso-argentino-tdah-3.pdf",
    ],
  },
  {
    name: "Comorbidities",
    Page: ComorbiditiesPage,
    sections: [
      ["Panorama", /rara vez viene solo/i],
      ["Ánimo y ansiedad", /^ansiedad \(/i],
      ["Neurodesarrollo", /interacción social/i],
      ["Impulsividad", /trastorno bipolar/i],
      ["Evaluación", /prioridades de tratamiento/i],
    ],
    next: ["Ver tratamientos", "/tratamientos"],
    documents: [
      "/primer-consenso-argentino-tdah-2.pdf",
      "/primer-consenso-argentino-tdah-3.pdf",
      "/international-consensus-208-conclusions.pdf",
    ],
  },
] as const)("$name", ({ Page, sections, next, documents }) => {
  test("shows only the selected section and offers the expected next actions", () => {
    render(<Page />);
    const navigator = within(screen.getByRole("navigation", { name: "Pasos de la guía" }));
    const article = within(screen.getByRole("article"));
    expect(navigator.queryAllByRole("button").length).toBe(sections.length);

    for (const [step, heading] of sections) {
      fireEvent.click(navigator.getByRole("button", { name: step }));
      const title = article.getByRole("heading", { level: 2, name: step });
      expect(title.parentElement?.querySelector("p")?.textContent).toMatch(/\S/);
      expect(article.getByRole("heading", { name: heading }).textContent).toMatch(heading);
      for (const [other, hiddenHeading] of sections) {
        if (other !== step) {
          expect(Boolean(article.queryByRole("heading", { name: hiddenHeading }))).toBe(false);
        }
      }
    }

    expect(article.queryAllByRole("button", { name: "Siguiente" }).length).toBe(0);
    expect(article.getByRole("link", { name: "Buscar especialistas" }).getAttribute("href")).toBe("/especialistas");
    expect(article.getByRole("link", { name: next[0] }).getAttribute("href")).toBe(next[1]);
  });

  test("links its references to bundled publications", () => {
    render(<Page />);
    const hrefs = screen.getAllByRole("link", { name: "Ver documento" }).map((link) => link.getAttribute("href"));
    expect(hrefs).toEqual([...documents]);
    for (const href of hrefs) {
      expect(existsSync(new URL(`../public${href}`, import.meta.url))).toBe(true);
    }
  });
});

test("shows the comorbidity figures on the overview", () => {
  render(<ComorbiditiesPage />);
  const article = within(screen.getByRole("article"));
  expect(article.getByText("Comorbilidad").parentElement?.textContent).toMatch(/~80%/);
  expect(article.getByText("Ansiedad").parentElement?.textContent).toMatch(/~50%/);
  expect(article.getByText("Depresión").parentElement?.textContent).toMatch(/18-53%/);
});
