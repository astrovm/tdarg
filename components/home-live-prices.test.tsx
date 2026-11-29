import { describe, expect, test } from "bun:test";
import { render, screen, within } from "@testing-library/react";

import { medication } from "@/test/fixtures";

import { HomeLivePrices } from "./home-live-prices";

describe("HomeLivePrices", () => {
  test("shows the cheapest price per dose in thousands", () => {
    render(
      <HomeLivePrices
        medications={[
          medication({ brand: "LUDOXA 30 mg", strength: "30 mg", price: 190776 }),
          medication({ code: "2", brand: "LUDOXA 30 mg", strength: "30 mg", price: 150400 }),
          medication({ code: "3", brand: "LUDOXA 30 mg", strength: "30 mg", price: 0 }),
          medication({ code: "4", name: "metilfenidato", brand: "CONCERTA 54 MG", strength: " 54  MG ", price: 99500 }),
          medication({ code: "5", name: "metilfenidato", brand: "RITALINA 30 mg", strength: "30 mg", price: 10000 }),
          medication({ code: "6", brand: "LUDOXA 30 mg", strength: "30 mg/ml", price: 1000 }),
          medication({ code: "7", name: "metilfenidato", brand: "OTRA MARCA", strength: "54 mg", price: 1000 }),
          medication({ code: "8", name: "metilfenidato", brand: "CONCERTA", strength: "54MG", price: 1000 }),
        ]}
      />,
    );

    const link = screen.getByRole("link");
    expect(link.getAttribute("href")).toBe("/precios");
    const prices = within(link);
    expect(prices.getByText("Ludoxa").parentElement?.textContent).toMatch(/30 mg\$150k50 mg70 mg/);
    expect(prices.getByText("Concerta").parentElement?.textContent).toMatch(/18 mg36 mg54 mg\$100k/);
    expect(prices.getAllByText(/^\$/).map((price) => price.textContent)).toEqual(["$150k", "$100k"]);
  });

  test("renders nothing without matching prices", () => {
    const { container } = render(
      <HomeLivePrices medications={[medication({ brand: "STRATTERA 40 mg", strength: "40 mg" })]} />,
    );

    expect(container.innerHTML).toBe("");
  });
});
