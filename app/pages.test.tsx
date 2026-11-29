import { afterEach, describe, expect, mock, spyOn, test } from "bun:test";
import { render, screen, within } from "@testing-library/react";
import { createMetadataElements } from "next/dist/lib/metadata/metadata-elements";
import type { Metadata } from "next";
import { renderToStaticMarkup } from "react-dom/server";

import * as server from "@/lib/medications/server";
import { medication } from "@/test/fixtures";

import LegislationPage from "./legislacion/page";
import RootLayout, { metadata } from "./layout";
import HomePage from "./page";
import PricesPage, { metadata as pricesMetadata } from "./precios/page";
import { metadata as treatmentsMetadata } from "./tratamientos/layout";

const SNAPSHOT = {
  data: [medication({ brand: "LUDOXA 30 mg", strength: "30 mg", price: 150000 })],
  updatedAt: "2026-09-26T13:05:00.000Z",
  stale: false,
};

let spy: ReturnType<typeof spyOn> | undefined;

afterEach(() => {
  spy?.mockRestore();
  spy = undefined;
});

describe("RootLayout", () => {
  test("renders the page inside the theme provider with the footer", () => {
    const html = renderToStaticMarkup(
      <RootLayout>
        <p>Contenido</p>
      </RootLayout>,
    );

    expect(html).toContain('<html lang="es">');
    expect(html).toContain('class="font-inter min-h-screen"');
    expect(html).toContain("<p>Contenido</p>");
    expect(html).toContain("tdarg@4st.li");
    expect(metadata.metadataBase?.toString()).toBe("https://tdarg.com.ar/");
  });
});

describe("HomePage", () => {
  test("links to every section and shows live prices", async () => {
    spy = spyOn(server, "getPrices").mockResolvedValue(SNAPSHOT);

    render(await HomePage());

    expect(screen.getByRole("heading", { level: 1, name: "TDAH en Argentina" })).toBeDefined();
    const main = within(screen.getByRole("main"));
    for (const [name, href] of [
      ["Precios", "/precios"],
      ["Especialistas", "/especialistas"],
      ["Legislación", "/legislacion"],
      ["Diagnóstico", "/diagnostico"],
      ["Tratamientos", "/tratamientos"],
      ["Comorbilidades", "/comorbilidades"],
    ]) {
      const heading = main.getByRole("heading", { level: 2, name });
      expect(heading.closest("a")?.getAttribute("href")).toBe(href);
    }
    expect(screen.getByText("$150k")).toBeDefined();
  });
});

test.each([
  ["/precios", null, pricesMetadata,
    "Precios de medicamentos para TDAH | Tdarg", /metilfenidato.*precio por mg.*cobertura/i],
  ["/tratamientos", treatmentsMetadata, null,
    "Tratamientos para el TDAH | Tdarg", /medicación.*terapia.*rutina/i],
] satisfies Array<[string, Metadata | null, Metadata | null, string, RegExp]>)(
  "%s renders a route-specific title, description and absolute canonical URL",
  async (pathname, layoutMetadata, pageMetadata, title, description) => {
    // Next aliases this marker to an empty module in its server compiler.
    mock.module("server-only", () => ({}));
    const { accumulateMetadata, createSelectedMetadata } =
      await import("next/dist/lib/metadata/resolve-metadata");
    const resolved = await accumulateMetadata(
      pathname,
      // Next collects one entry per segment, including absent exports.
      [[metadata, null], [layoutMetadata, null], [pageMetadata, null]],
      Promise.resolve(pathname),
      { trailingSlash: false, isStaticMetadataRouteFile: false },
    );
    const html = renderToStaticMarkup(
      <html lang="es"><head>{createMetadataElements(createSelectedMetadata(resolved))}</head><body /></html>,
    );
    const { head } = new DOMParser().parseFromString(html, "text/html");

    expect(head.querySelector("title")?.textContent).toBe(title);
    expect(head.querySelector('meta[name="description"]')?.getAttribute("content")).toMatch(description);
    expect(head.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe(`https://tdarg.com.ar${pathname}`);
  },
);

describe("PricesPage", () => {
  test("renders the server prices", async () => {
    spy = spyOn(server, "getPrices").mockResolvedValue(SNAPSHOT);

    render(await PricesPage());

    expect(screen.getByText("Ludoxa 30 mg")).toBeDefined();
  });
});

describe("LegislationPage", () => {
  test("shows each topic with its key points and sources", () => {
    render(<LegislationPage />);

    expect(screen.getByText("Por qué sigue siendo difícil conseguir estimulantes")).toBeDefined();
    expect(screen.getByText("Por qué la cobertura no llega al 70%")).toBeDefined();
    expect(screen.getAllByText("Puntos clave")).toHaveLength(2);
    expect(screen.getByText("Circuito original:")).toBeDefined();
    expect(screen.getByText(/^\d+ documentos$/)).toBeDefined();
  });
});

describe("route layouts", () => {
  test.each(["comorbilidades", "diagnostico", "especialistas", "tratamientos"])(
    "%s passes its page through and sets the canonical URL",
    async (route) => {
      const { default: Layout, metadata } = await import(`./${route}/layout`);

      render(
        <Layout>
          <p>Contenido</p>
        </Layout>,
      );

      expect(screen.getByText("Contenido")).toBeDefined();
      expect(metadata.alternates.canonical).toBe(`/${route}`);
    },
  );
});
