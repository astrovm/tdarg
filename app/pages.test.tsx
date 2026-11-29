import { afterEach, describe, expect, mock, spyOn, test } from "bun:test";
import { render, screen, within } from "@testing-library/react";
import { createMetadataElements } from "next/dist/lib/metadata/metadata-elements";
import type { Metadata } from "next";
import { renderToStaticMarkup } from "react-dom/server";

import * as server from "@/lib/medications/server";
import { medication } from "@/test/fixtures";
import { Inter } from "@/test/next-font";

import { metadata as comorbiditiesMetadata } from "./comorbilidades/layout";
import { metadata as diagnosisMetadata } from "./diagnostico/layout";
import { metadata as specialistsMetadata } from "./especialistas/layout";
import LegislationPage, { metadata as legislationMetadata } from "./legislacion/page";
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
  test("preloads the Latin Inter subset", () => {
    expect(Inter.mock.calls).toEqual([[{ subsets: ["latin"], preload: true }]]);
  });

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

async function renderHead(pathname: string, layoutMetadata: Metadata | null = null, pageMetadata: Metadata | null = null) {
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
  return new DOMParser().parseFromString(html, "text/html").head;
}

test("renders the site's default title, identity and icons", async () => {
  const head = await renderHead("/");
  expect(head.querySelector("title")?.textContent).toBe("Tdarg - TDAH en Argentina");
  expect(head.querySelector('meta[name="description"]')?.getAttribute("content")).toMatch(/medicamentos.*especialistas.*legislación/i);
  expect(head.querySelector('meta[name="keywords"]')?.getAttribute("content")).toMatch(/TDAH.*Argentina/);
  for (const name of ["author", "creator", "publisher"]) {
    expect(head.querySelector(`meta[name="${name}"]`)?.getAttribute("content")).toBe("Tdarg");
  }
  for (const rel of ["icon", "shortcut icon"]) {
    expect(head.querySelector(`link[rel="${rel}"]`)?.getAttribute("href")).toBe("/favicon.svg");
  }
});

test.each([
  ["/precios", null, pricesMetadata,
    "Precios de medicamentos para TDAH | Tdarg", /metilfenidato.*precio por mg.*cobertura/i],
  ["/tratamientos", treatmentsMetadata, null,
    "Tratamientos para el TDAH | Tdarg", /medicación.*terapia.*rutina/i],
  ["/comorbilidades", comorbiditiesMetadata, null,
    "Comorbilidades del TDAH | Tdarg", /ansiedad.*autismo/i],
  ["/diagnostico", diagnosisMetadata, null,
    "Cómo se diagnostica el TDAH | Tdarg", /evaluación clínica.*consulta/i],
  ["/especialistas", specialistsMetadata, null,
    "Especialistas en TDAH en Argentina | Tdarg", /provincia.*especialidad.*cobertura/i],
  ["/legislacion", null, legislationMetadata,
    "Legislación: receta y cobertura de medicamentos para TDAH | Tdarg", /receta.*cobertura PMO/i],
] satisfies Array<[string, Metadata | null, Metadata | null, string, RegExp]>)(
  "%s renders a route-specific title, description and absolute canonical URL",
  async (pathname, layoutMetadata, pageMetadata, title, description) => {
    const head = await renderHead(pathname, layoutMetadata, pageMetadata);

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
    const main = within(screen.getByRole("main"));
    const lists = main.getAllByRole("list");
    expect(lists.map((list) => within(list).getAllByRole("listitem").length)).toEqual([4, 5, 9]);
    for (const label of ["Nación", "Jurisdicción local", "Farmacia/plataforma", "PMO", "Financiador", "Paciente"]) {
      expect(main.getByText(label).textContent).toBe(label);
    }
    expect(within(lists[2]).getAllByRole("listitem").map((item) => item.id)).toEqual(
      Array.from({ length: 9 }, (_, i) => `ref-${i + 1}`),
    );
    const references = within(lists[2]).getAllByRole("listitem");
    const expectedSources = [
      ["Ley 19.303 - Psicotrópicos", "https://servicios.infoleg.gob.ar/infolegInternet/anexos/20000-24999/20966/texact.htm"],
      ["Ley 27.553 - Recetas electrónicas o digitales", "https://servicios.infoleg.gob.ar/infolegInternet/anexos/340000-344999/340919/texact.htm"],
      ["Decreto 98/2023 - Reglamentación Ley 27.553", "https://servicios.infoleg.gob.ar/infolegInternet/anexos/380000-384999/380005/norma.htm"],
      ["Decreto 345/2024 - Receta electrónica", "https://servicios.infoleg.gob.ar/infolegInternet/anexos/395000-399999/398297/norma.htm"],
      ["Resolución 2214/2025 - Receta electrónica", "https://www.argentina.gob.ar/normativa/nacional/resoluci%C3%B3n-2214-2025-415349/texto"],
      ["Disposición 1/2025 - Sistemas de información sanitaria", "https://www.argentina.gob.ar/normativa/nacional/disposici%C3%B3n-1-2025-415504/texto"],
      ["PBA Resolución 140/2025", "https://normas.gba.gob.ar/documentos/BMaJDOca.pdf"],
      ["CABA Ley 6439", "https://boletinoficial.buenosaires.gob.ar/normativaba/norma/564546"],
      ["Resolución 310/2004 - Cobertura de medicamentos", "https://www.argentina.gob.ar/normativa/nacional/resoluci%C3%B3n-310-2004-94218/texto"],
    ];

    for (const [index, [title, url]] of expectedSources.entries()) {
      const reference = within(references[index]);
      expect(reference.getByText(title).textContent).toBe(title);
      expect(reference.getByRole("link", { name: "Ver documento" }).getAttribute("href")).toBe(url);
    }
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
