import { describe, expect, spyOn, test } from "bun:test";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import specialists from "@/lib/specialists/data";

import SpecialistsPage from "./page";

function resultCount() {
  return document.querySelector("[aria-live=polite]")?.textContent;
}

async function choose(user: ReturnType<typeof userEvent.setup>, select: string, option: RegExp) {
  await user.click(screen.getByRole("combobox", { name: select }));
  await user.click(screen.getByRole("option", { name: option }));
}

describe("SpecialistsPage", () => {
  test("shows the first page of specialists and loads more", async () => {
    const user = userEvent.setup();
    render(<SpecialistsPage />);

    expect(screen.getAllByRole("article")).toHaveLength(20);
    expect(resultCount()).toBe(`${specialists.length} especialistas`);

    await user.click(screen.getByRole("button", { name: `Ver 20 más (${specialists.length - 20} restantes)` }));
    expect(screen.getAllByRole("article")).toHaveLength(40);
  });

  test("updates the cards after filtering without duplicate identities", () => {
    const errors = spyOn(console, "error").mockImplementation(() => {});
    try {
      render(<SpecialistsPage />);
      fireEvent.change(screen.getByRole("searchbox"), { target: { value: "Rovere" } });
      expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(["Dr. Osvaldo Rovere"]);
      expect(errors.mock.calls.map((args) => String(args[0]))).toEqual([]);
    } finally {
      errors.mockRestore();
    }
  });

  test.each(["Provincia", "Especialidad", "Buscar", "Limpiar filtros"])(
    "returns to the first page after using %s",
    async (filter) => {
      const user = userEvent.setup();
      render(<SpecialistsPage />);
      await user.click(screen.getByRole("button", { name: /^Ver 20 más/ }));
      expect(screen.getAllByRole("article")).toHaveLength(40);

      if (filter === "Provincia") {
        await choose(user, "Provincia", /^CABA \(/);
      } else if (filter === "Especialidad") {
        await choose(user, "Especialidad", /^Psiquiatra \(/);
      } else if (filter === "Buscar") {
        fireEvent.change(screen.getByRole("searchbox"), { target: { value: " " } });
      } else {
        fireEvent.change(screen.getByRole("searchbox"), { target: { value: "zzzz" } });
        await user.click(screen.getByRole("button", { name: "Limpiar filtros" }));
      }

      expect(screen.getAllByRole("article")).toHaveLength(20);
    },
  );

  test("filters by province, including specialists in two provinces", async () => {
    const user = userEvent.setup();
    render(<SpecialistsPage />);

    await choose(user, "Provincia", /^Buenos Aires \(/);

    const inBuenosAires = specialists.filter((s) => s.provinces.includes("Buenos Aires"));
    expect(resultCount()).toBe(`${inBuenosAires.length} especialistas en Buenos Aires`);
    await user.type(screen.getByRole("searchbox"), "Christie");
    expect(screen.getByText("Lic. Ines Christie Newbery")).toBeDefined();
  });

  test("finds specialists without a known province", async () => {
    const user = userEvent.setup();
    render(<SpecialistsPage />);

    await choose(user, "Provincia", /^Ubicación a confirmar/);

    expect(resultCount()).toBe("1 especialista con ubicación a confirmar");
    expect(screen.queryAllByRole("button", { name: /^Ver \d+ más/ })).toHaveLength(0);
    const card = screen.getByRole("article");
    expect(within(card).getByText("Dra. Valeria Berlin")).toBeDefined();
    expect(within(card).getByRole("link", { name: /WhatsApp/ }).getAttribute("href")).toBe(
      "https://wa.me/5491126432761",
    );
    expect(within(card).getByRole("link", { name: "Instagram" }).getAttribute("href")).toBe(
      "https://instagram.com/psiquiatra.valeriaberlin",
    );
  });

  test("shows real notes that start like a placeholder", async () => {
    const user = userEvent.setup();
    render(<SpecialistsPage />);

    await user.type(screen.getByRole("searchbox"), "Paula Harris");
    expect(within(screen.getByRole("article")).getByText("Consulta privada virtual")).toBeDefined();

    await user.clear(screen.getByRole("searchbox"));
    await user.type(screen.getByRole("searchbox"), "Paloma Legal");
    const card = screen.getByRole("article");
    expect(within(card).getByText("Consulta privada online")).toBeDefined();
    expect(within(card).getByText("Consulta privada; consultar reintegro")).toBeDefined();
  });

  test("hides placeholders on the card", async () => {
    const user = userEvent.setup();
    render(<SpecialistsPage />);

    await user.type(screen.getByRole("searchbox"), "Rovere");

    expect(within(screen.getByRole("article")).queryAllByText(/^Consult/)).toHaveLength(0);
  });

  test("filters by specialty and clears filters when nothing matches", async () => {
    const user = userEvent.setup();
    render(<SpecialistsPage />);

    await choose(user, "Especialidad", /^Pediatra \(/);
    const pediatricians = specialists.filter((s) => s.specialty === "Pediatra");
    expect(screen.getAllByRole("article")).toHaveLength(pediatricians.length);

    await user.type(screen.getByRole("searchbox"), "zzzz");
    expect(screen.getByText("No encontramos especialistas")).toBeDefined();

    await user.click(screen.getByRole("button", { name: "Limpiar filtros" }));
    expect(screen.getAllByRole("article")).toHaveLength(20);
    expect((screen.getByRole("searchbox") as HTMLInputElement).value).toBe("");
  });

  test("shows contact details, coverage and social links on the cards", async () => {
    const user = userEvent.setup();
    render(<SpecialistsPage />);

    await user.type(screen.getByRole("searchbox"), "Norma Cristina");
    const card = screen.getByRole("article");

    expect(within(card).getByRole("link", { name: "+54 11 4452-8765" }).getAttribute("href")).toBe(
      "tel:+541144528765",
    );
    expect(within(card).getByRole("link", { name: "info@athentun.org" })).toBeDefined();
    expect(within(card).getByText("Mar-Vie 8:00-11:00")).toBeDefined();
    expect(within(card).getByRole("link", { name: "Facebook" }).getAttribute("href")).toBe(
      "https://facebook.com/Athentun",
    );
  });

  test("shows each accepted coverage plan as a badge on the card", async () => {
    const user = userEvent.setup();
    render(<SpecialistsPage />);

    await user.type(screen.getByRole("searchbox"), "Rovere");
    const card = screen.getByRole("article");

    expect(within(card).getByText("OSDE")).toBeDefined();
  });

  test("flags specialists who only see children", async () => {
    const user = userEvent.setup();
    render(<SpecialistsPage />);

    await user.type(screen.getByRole("searchbox"), "Di Virgilio");
    expect(within(screen.getByRole("article")).getByText("Solo niños")).toBeDefined();

    await user.clear(screen.getByRole("searchbox"));
    await user.type(screen.getByRole("searchbox"), "Rovere");
    expect(within(screen.getByRole("article")).queryAllByText("Solo niños")).toHaveLength(0);
  });
});
