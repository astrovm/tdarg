import { afterAll, beforeAll, describe, expect, spyOn, test } from "bun:test";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import * as navigation from "next/navigation";

import { Header } from "./header";

let pathname: ReturnType<typeof spyOn<typeof navigation, "usePathname">>;
beforeAll(() => {
  pathname = spyOn(navigation, "usePathname").mockReturnValue("/precios");
});
afterAll(() => pathname.mockRestore());

describe("Header", () => {
  test("marks only the current page in both menus and links to each route", () => {
    render(<Header />);

    const toggle = screen.getByRole("button", { name: "Abrir menú" });
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");

    const menus = screen.getAllByRole("navigation", { name: "Principal" });
    expect(menus).toHaveLength(2);
    for (const menu of menus) {
      const links = within(menu).getAllByRole("link");
      expect(links.map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
        ["Precios", "/precios"],
        ["Especialistas", "/especialistas"],
        ["Legislación", "/legislacion"],
        ["Diagnóstico", "/diagnostico"],
        ["Tratamientos", "/tratamientos"],
        ["Comorbilidades", "/comorbilidades"],
      ]);
      expect(links.filter((link) => link.hasAttribute("aria-current")).map((link) => [
        link.textContent, link.getAttribute("aria-current"),
      ])).toEqual([["Precios", "page"]]);
    }
  });

  test("opens and closes the mobile menu", async () => {
    const user = userEvent.setup();
    render(<Header />);

    await user.click(screen.getByRole("button", { name: "Abrir menú" }));
    const menu = document.getElementById("mobile-menu")!;
    expect(within(menu).getAllByRole("link")).toHaveLength(6);

    await user.click(screen.getByRole("button", { name: "Cerrar menú" }));
    expect(Boolean(document.getElementById("mobile-menu"))).toBe(false);
  });

  test("closes the mobile menu after choosing a page", async () => {
    const user = userEvent.setup();
    render(<Header />);

    const toggle = screen.getByRole("button", { name: "Abrir menú" });
    await user.click(toggle);
    const [desktop, mobile] = screen.getAllByRole("navigation", { name: "Principal" });
    expect(desktop.id).toBe("");
    await user.click(within(mobile).getByRole("link", { name: "Legislación" }));

    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(Boolean(document.getElementById("mobile-menu"))).toBe(false);
  });
});
