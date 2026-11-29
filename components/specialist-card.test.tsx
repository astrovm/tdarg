import { describe, expect, test } from "bun:test";
import { render, screen, within } from "@testing-library/react";

import type { Specialist } from "@/lib/specialists/data";
import { SpecialistCard } from "./specialist-card";

const specialist: Specialist = {
  name: "Dra. Ejemplo",
  specialty: "Psiquiatra",
  provinces: ["CABA"],
  city: "Palermo",
  address: "Consultar",
  phone: "Consultar",
  email: "Consultar",
  hospital: "Consultar",
  experience: "Consultar",
  insurance: ["Consultar"],
  hours: "Consultar",
  type: "private",
};

function card(overrides: Partial<Specialist> = {}) {
  render(<SpecialistCard specialist={{ ...specialist, ...overrides }} />);
  return within(screen.getByRole("article"));
}

describe("SpecialistCard", () => {
  test("omits empty contact, coverage, hospital and address sections", () => {
    const article = card();
    expect(article.queryAllByRole("list")).toHaveLength(0);
    expect(article.queryAllByRole("link")).toHaveLength(0);
    expect(article.queryAllByRole("group", { name: "Enlaces de contacto" })).toHaveLength(0);
    expect(article.queryAllByLabelText("Cobertura")).toHaveLength(0);
    expect(article.queryAllByText("Consultar")).toHaveLength(0);
  });

  test.each([
    [{ phone: "+54 11 5555-0000" }, "+54 11 5555-0000"],
    [{ foundationEmail: "consultas@example.test" }, "consultas@example.test"],
    [{ hours: "Lunes de 9 a 11" }, "Lunes de 9 a 11"],
    [{ appointments: "Por formulario" }, "Turnos: Por formulario"],
  ] satisfies Array<[Partial<Specialist>, string]>)("shows a lone contact detail %j", (fields, expected) => {
    const article = card(fields);
    expect(article.getAllByRole("listitem").map((item) => item.textContent)).toEqual([expected]);
  });

  test.each([
    [{ linkedin: "https://www.linkedin.com/in/example/" }, "LinkedIn", "https://www.linkedin.com/in/example/"],
    [{ url: "https://clinic.example.test/" }, "Web", "https://clinic.example.test/"],
    [{ whatsapp: "+54 9 11 5555-0000" }, "WhatsApp", "https://wa.me/5491155550000"],
  ] satisfies Array<[Partial<Specialist>, string, string]>)("shows a lone contact link %j", (fields, label, href) => {
    const article = card(fields);
    const links = within(article.getByRole("group", { name: "Enlaces de contacto" }));
    expect(links.getByRole("link", { name: label }).getAttribute("href")).toBe(href);
  });

  test("lists real coverage plans without placeholders", () => {
    const article = card({ insurance: ["Consultar", "Plan A"] });
    expect(article.getByText("Plan A").textContent).toBe("Plan A");
    expect(article.queryAllByText("Consultar")).toHaveLength(0);
  });

  test.each(["Consulta privada", "dra. ejemplo", "Consultar"])("does not repeat a placeholder or redundant hospital (%s)", (hospital) => {
    const article = card({ hospital, address: "Calle de ejemplo 123" });
    expect(article.queryAllByText(hospital)).toHaveLength(0);
    expect(article.getByText("Calle de ejemplo 123").textContent).toBe("Calle de ejemplo 123");
  });

  test("does not repeat an address that is identical to the hospital", () => {
    const article = card({ hospital: "Hospital de Ejemplo", address: "Hospital de Ejemplo" });
    expect(article.getAllByText("Hospital de Ejemplo")).toHaveLength(1);
  });

  test("omits a generic hospital name that only repeats the provider type", () => {
    const article = card({ type: "hospital", hospital: "Hospital" });
    expect(article.queryAllByText("Hospital")).toHaveLength(0);
  });

  test.each(["Clínica-Solo niños", "Clínica  -   Solo niños"])("separates the children-only note from the clinic name (%s)", (hospital) => {
    const article = card({ hospital });
    expect(article.getByText("Clínica").textContent).toBe("Clínica");
    expect(article.getByText("Solo niños").textContent).toBe("Solo niños");
  });
});
