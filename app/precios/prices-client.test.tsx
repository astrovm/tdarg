import { afterEach, describe, expect, spyOn, test } from "bun:test";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import type { PriceSnapshot } from "@/lib/medications/types";
import { medication } from "@/test/fixtures";

import { PricesClient } from "./prices-client";

const MEDICATIONS = [
  medication({ code: "1", brand: "LUDOXA 30 mg x 30 c#ps.duras", strength: "30 mg", price: 190000 }),
  medication({ code: "2", brand: "LUDOXA 50 mg x 30 c#ps.duras", strength: "50 mg", price: 210000 }),
  medication({
    code: "3",
    name: "metilfenidato",
    brand: "CONCERTA 54 MG COMP.X 30",
    laboratory: "JANSSEN",
    strength: "54 mg",
    price: 100000,
  }),
  medication({
    code: "4",
    name: "metilfenidato",
    brand: "RITALINA 10 MG COMP.X 30",
    laboratory: "NOVARTIS",
    strength: "10 mg",
    price: 30000,
  }),
  medication({ code: "5", name: "atomoxetina", brand: "RECIT 40 MG CAPS.X 28", strength: "40 mg", price: 80000 }),
  medication({ code: "6", name: "modafinilo", brand: "MODIALEX 100 MG COMP.X 30", strength: "100 mg", price: 60000 }),
  medication({ code: "7", name: "armodafinilo", brand: "ARMOTEST", strength: "Sin dosis" }),
  medication({ code: "8", name: "bupropion", brand: "BUPROTEST", strength: "150 mg" }),
];

const SNAPSHOT: PriceSnapshot = {
  data: MEDICATIONS,
  updatedAt: "2026-09-26T13:05:00.000Z",
  stale: false,
};

function brandsIn(heading: string) {
  const section = screen.getByRole("heading", { level: 3, name: heading }).parentElement!;
  return within(section)
    .getAllByRole("listitem")
    .map((item) => item.querySelector(".font-semibold")!.textContent);
}

async function choose(user: ReturnType<typeof userEvent.setup>, select: string, option: string) {
  const trigger = screen.getByRole("combobox", { name: select });
  fireEvent.keyDown(trigger, { key: "Enter" });
  await user.click(screen.getByRole("option", { name: option }));
}

let fetchSpy: ReturnType<typeof spyOn<typeof globalThis, "fetch">> | undefined;

afterEach(() => {
  fetchSpy?.mockRestore();
  fetchSpy = undefined;
});

describe("PricesClient", () => {
  test("groups medications by approval and sorts by price", () => {
    render(<PricesClient initial={SNAPSHOT} />);

    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "Estimulantes",
      "No estimulantes",
      "Uso off-label",
    ]);
    expect(brandsIn("metilfenidato")).toEqual(["Ritalina 10 mg", "Concerta 54 mg"]);
    expect(screen.getByRole("combobox", { name: "Ordenar por" }).textContent).toBe("Menor precio");
    const source = screen.getByRole("link", { name: "Alfa Beta" });
    expect(source.getAttribute("href")).toBe("https://www.alfabeta.net/precio/");
    expect(source.parentElement!.textContent).toBe("Precios de Alfa Beta, 26/9/2026, 10:05");
  });

  test("shows the -40% price for every medication, off-label ones included", () => {
    render(<PricesClient initial={SNAPSHOT} />);

    expect(screen.getAllByRole("listitem")).toHaveLength(MEDICATIONS.length);
    for (const item of screen.getAllByRole("listitem")) {
      expect(within(item).getAllByText(/^-40%: \$\s[\d.]+$/).length).toBeGreaterThan(0);
    }

    const ritalina = screen.getByText("Ritalina 10 mg").closest("li")!;
    expect(within(ritalina).getAllByText(/^-40%: \$\s18\.000$/).length).toBeGreaterThan(0);
    const modialex = screen.getByText("Modialex 100 mg").closest("li")!;
    expect(within(modialex).getAllByText(/^-40%: \$\s36\.000$/).length).toBeGreaterThan(0);
  });

  test.each([
    ["  METILFENIDATO  ", ["Ritalina 10 mg", "Concerta 54 mg"]],
    ["  cOnCeRtA  ", ["Concerta 54 mg"]],
    ["  nOVARTIS  ", ["Ritalina 10 mg"]],
  ])("searches for %j by ingredient, brand or laboratory", (query, expected) => {
    render(<PricesClient initial={SNAPSHOT} />);

    fireEvent.change(screen.getByRole("searchbox"), { target: { value: query } });

    expect(brandsIn("metilfenidato")).toEqual(expected);
    expect(screen.getAllByRole("listitem")).toHaveLength(expected.length);
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "Estimulantes",
    ]);
  });

  test("filters by ingredient and dose", async () => {
    const user = userEvent.setup();
    render(<PricesClient initial={SNAPSHOT} />);

    await choose(user, "Medicamento", "lisdexanfetamina");
    expect(brandsIn("lisdexanfetamina")).toEqual(["Ludoxa 30 mg", "Ludoxa 50 mg"]);
    expect(Boolean(screen.queryByText("Concerta 54 mg"))).toBe(false);

    await choose(user, "Dosis", "50 mg");
    expect(brandsIn("lisdexanfetamina")).toEqual(["Ludoxa 50 mg"]);

    // A dose that the new ingredient does not have falls back to all doses
    await choose(user, "Medicamento", "metilfenidato");
    expect(brandsIn("metilfenidato")).toEqual(["Ritalina 10 mg", "Concerta 54 mg"]);

    await choose(user, "Medicamento", "Todos los medicamentos");
    expect(screen.getByRole("combobox", { name: "Dosis" }).textContent).toBe("Todas las dosis");
    expect(screen.getAllByRole("listitem")).toHaveLength(MEDICATIONS.length);
  });

  test("does not confuse modafinilo with armodafinilo", async () => {
    const user = userEvent.setup();
    render(<PricesClient initial={SNAPSHOT} />);

    await choose(user, "Medicamento", "modafinilo");

    expect(brandsIn("modafinilo")).toEqual(["Modialex 100 mg"]);
    expect(Boolean(screen.queryByRole("heading", { name: "armodafinilo" }))).toBe(false);
  });

  test("shows all available doses when refreshed prices no longer have the selected dose", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<PricesClient initial={SNAPSHOT} />);

    await choose(user, "Dosis", "50 mg");
    expect(brandsIn("lisdexanfetamina")).toEqual(["Ludoxa 50 mg"]);

    const refreshed = { ...SNAPSHOT, data: MEDICATIONS.filter((med) => med.strength !== "50 mg") };
    rerender(<PricesClient initial={refreshed} />);

    expect(screen.getByRole("combobox", { name: "Dosis" }).textContent).toBe("Todas las dosis");
    expect(screen.getAllByRole("listitem")).toHaveLength(refreshed.data.length);
  });

  test("updates the ingredient options and falls back to all when the selected ingredient is gone", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<PricesClient initial={SNAPSHOT} />);

    await choose(user, "Medicamento", "modafinilo");
    expect(brandsIn("modafinilo")).toEqual(["Modialex 100 mg"]);

    const refreshed = { ...SNAPSHOT, data: MEDICATIONS.filter((med) => med.name !== "modafinilo") };
    rerender(<PricesClient initial={refreshed} />);

    const ingredient = screen.getByRole("combobox", { name: "Medicamento" });
    expect(ingredient.textContent).toBe("Todos los medicamentos");
    expect(screen.getAllByRole("listitem")).toHaveLength(refreshed.data.length);

    await user.click(ingredient);
    expect(Boolean(screen.queryByRole("option", { name: "modafinilo" }))).toBe(false);
    expect(screen.getByRole("option", { name: "armodafinilo" }).textContent).toBe("armodafinilo");
  });

  test("clears both filters when the selected ingredient disappears, even if its dose is still available", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<PricesClient initial={SNAPSHOT} />);
    const refreshed = {
      ...SNAPSHOT,
      data: [
        medication({ code: "9", name: "metilfenidato", brand: "Rubifen", strength: "30 mg", price: 80000 }),
        MEDICATIONS[2],
      ],
    };

    await choose(user, "Medicamento", "lisdexanfetamina");
    await choose(user, "Dosis", "30 mg");
    expect(brandsIn("lisdexanfetamina")).toEqual(["Ludoxa 30 mg"]);

    rerender(<PricesClient initial={refreshed} />);
    expect(screen.getByRole("combobox", { name: "Medicamento" }).textContent).toBe("Todos los medicamentos");
    expect(screen.getByRole("combobox", { name: "Dosis" }).textContent).toBe("Todas las dosis");
    expect(brandsIn("metilfenidato")).toEqual(["Rubifen 30 mg", "Concerta 54 mg"]);

    rerender(<PricesClient initial={SNAPSHOT} />);
    expect(screen.getByRole("combobox", { name: "Medicamento" }).textContent).toBe("Todos los medicamentos");
    expect(screen.getByRole("combobox", { name: "Dosis" }).textContent).toBe("Todas las dosis");
    expect(brandsIn("lisdexanfetamina")).toEqual(["Ludoxa 30 mg", "Ludoxa 50 mg"]);
    expect(screen.getAllByRole("listitem")).toHaveLength(MEDICATIONS.length);
  });

  test("orders ingredients and offers only distinct numeric doses", async () => {
    render(<PricesClient initial={{
      ...SNAPSHOT,
      data: [
        ...MEDICATIONS.toReversed(),
        medication({ ...MEDICATIONS[0], code: "duplicate-dose" }),
      ],
    }} />);

    expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual([
      "lisdexanfetamina", "metilfenidato", "atomoxetina", "modafinilo", "armodafinilo", "bupropion",
    ]);
    const ingredient = screen.getByRole("combobox", { name: "Medicamento" });
    expect(ingredient.textContent).toBe("Todos los medicamentos");
    await act(async () => { fireEvent.keyDown(ingredient, { key: "Enter" }); });
    expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual([
      "Todos los medicamentos", "lisdexanfetamina", "metilfenidato", "atomoxetina",
      "modafinilo", "armodafinilo", "bupropion",
    ]);
    await act(async () => { fireEvent.keyDown(screen.getByRole("listbox"), { key: "Escape" }); });

    const dose = screen.getByRole("combobox", { name: "Dosis" });
    expect(dose.textContent).toBe("Todas las dosis");
    await act(async () => { fireEvent.keyDown(dose, { key: "Enter" }); });
    expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual([
      "Todas las dosis", "10 mg", "30 mg", "40 mg", "50 mg", "54 mg", "100 mg", "150 mg",
    ]);
  });

  test("sorts by price per mg and by name", async () => {
    const user = userEvent.setup();
    render(<PricesClient initial={SNAPSHOT} />);

    await choose(user, "Ordenar por", "Menor precio por mg");
    expect(brandsIn("metilfenidato")).toEqual(["Concerta 54 mg", "Ritalina 10 mg"]);

    await choose(user, "Ordenar por", "Nombre");
    expect(brandsIn("lisdexanfetamina")).toEqual(["Ludoxa 30 mg", "Ludoxa 50 mg"]);
    expect(brandsIn("metilfenidato")).toEqual(["Concerta 54 mg", "Ritalina 10 mg"]);
  });

  test("uses brand and numeric dose to break price-per-mg ties and puts unknown costs last", async () => {
    const user = userEvent.setup();
    render(<PricesClient initial={{
      ...SNAPSHOT,
      data: [
        medication({ code: "1", brand: "ZETA", strength: "10 mg", price: 100 }),
        medication({ code: "2", brand: "ALAMO", strength: "50 mg", price: 15000, presentation: "x 30" }),
        medication({ code: "3", brand: "BETA", strength: "10 mg", price: 3000, presentation: "x 30" }),
        medication({ code: "4", brand: "ÁLAMO", strength: "30 mg", price: 9000, presentation: "x 30" }),
        medication({ code: "5", brand: "DELTA", strength: "10 mg", price: 1500, presentation: "x 30" }),
        medication({ code: "6", brand: "ALAMO", strength: "Sin dosis", price: 200 }),
      ],
    }} />);

    await choose(user, "Ordenar por", "Menor precio por mg");
    expect(brandsIn("lisdexanfetamina")).toEqual([
      "Delta 10 mg", "Álamo 30 mg", "Alamo 50 mg", "Beta 10 mg", "Alamo Sin dosis", "Zeta 10 mg",
    ]);

    await choose(user, "Ordenar por", "Nombre");
    expect(brandsIn("lisdexanfetamina")).toEqual([
      "Alamo Sin dosis", "Álamo 30 mg", "Alamo 50 mg", "Beta 10 mg", "Delta 10 mg", "Zeta 10 mg",
    ]);
  });

  test("shows the full price as whole pesos and the cost per mg with cents", () => {
    render(<PricesClient initial={SNAPSHOT} />);

    const row = screen.getByText("Concerta 54 mg").closest("li");
    expect(row?.textContent).toMatch(/\$\s100\.000(?![\d,])/);
    expect(row?.textContent).toMatch(/\$\s61,73/);
  });

  test("says when nothing matches the search", async () => {
    const user = userEvent.setup();
    render(<PricesClient initial={SNAPSHOT} />);

    await user.type(screen.getByRole("searchbox"), "zzzz");

    expect(screen.getByText(/No se encontraron medicamentos/)).toBeDefined();
  });

  test("warns when the prices are stale", () => {
    render(<PricesClient initial={{ ...SNAPSHOT, stale: true }} />);

    expect(screen.getByRole("alert").textContent).toContain("No pudimos actualizar los precios");
  });

  test("loads prices in the browser when the server had none", async () => {
    fetchSpy = spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json({ data: MEDICATIONS, timestamp: SNAPSHOT.updatedAt, stale: false }),
    );
    render(<PricesClient initial={{ data: [], updatedAt: SNAPSHOT.updatedAt, stale: true }} />);

    expect(screen.getByText("Cargando precios...")).toBeDefined();
    expect(Boolean(screen.queryByRole("link", { name: "Alfa Beta" }))).toBe(false);
    expect(await screen.findByText("Concerta 54 mg")).toBeDefined();
  });

  test("shows an error when no prices are available", async () => {
    fetchSpy = spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline"));
    render(<PricesClient initial={{ data: [], updatedAt: SNAPSHOT.updatedAt, stale: true }} />);

    expect((await screen.findByRole("alert")).textContent).toContain(
      "No pudimos conseguir los precios",
    );
  });
});
