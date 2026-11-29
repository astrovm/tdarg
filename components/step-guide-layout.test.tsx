import { afterEach, describe, expect, spyOn, test } from "bun:test";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Brain } from "lucide-react";

import { StepGuideLayout } from "./step-guide-layout";

const STEPS = [1, 2, 3].map((id) => ({
  id,
  title: `Paso ${id}`,
  subtitle: `Detalle ${id}`,
  icon: Brain,
}));

const FINAL_ACTIONS = [
  { href: "/especialistas", label: "Buscar especialistas" },
  { href: "/tratamientos", label: "Ver tratamientos" },
];

function renderGuide(references?: Array<{ id: number; title: string; url: string }>, finalActions = FINAL_ACTIONS) {
  const view = render(
    <StepGuideLayout
      title="Guía"
      description="Descripción de la guía"
      steps={STEPS}
      accent="bg-muted"
      finalActions={finalActions}
      references={references}
    >
      {(currentStep) => <p>Contenido del paso {currentStep}</p>}
    </StepGuideLayout>,
  );
  const navigation = within(screen.getByRole("navigation", { name: "Pasos de la guía" }));
  const stepButtons = navigation.queryAllByRole("button");
  expect(stepButtons.length).toBe(STEPS.length);
  return { ...view, stepButtons };
}

afterEach(() => {
  window.history.replaceState(null, "", "/");
});

describe("StepGuideLayout", () => {
  test("moves between steps with the buttons and the step list", async () => {
    const user = userEvent.setup();
    const { stepButtons } = renderGuide();

    expect(screen.getByText("Contenido del paso 1")).toBeDefined();
    expect((screen.getByRole("button", { name: /Anterior/ }) as HTMLButtonElement).disabled).toBe(true);
    expect(stepButtons.map((button) => button.getAttribute("aria-current"))).toEqual(["step", null, null]);

    await user.click(screen.getByRole("button", { name: /Siguiente/ }));
    expect(screen.getByRole("heading", { level: 2, name: "Paso 2" })).toBeDefined();

    await user.click(screen.getByRole("button", { name: /Anterior/ }));
    expect(screen.getByText("Contenido del paso 1")).toBeDefined();

    await user.click(screen.getByRole("button", { name: /Paso 3/ }));
    expect(stepButtons.map((button) => button.getAttribute("aria-current"))).toEqual([null, null, "step"]);
  });

  test("shows the final actions on the last step", async () => {
    const user = userEvent.setup();
    renderGuide();

    await user.click(screen.getByRole("button", { name: /Paso 3/ }));

    expect(screen.queryAllByRole("button", { name: /Siguiente/ }).length).toBe(0);
    expect(screen.getByRole("link", { name: "Buscar especialistas" }).getAttribute("href")).toBe(
      "/especialistas",
    );
    expect(screen.getByRole("link", { name: "Ver tratamientos" }).getAttribute("href")).toBe(
      "/tratamientos",
    );
  });

  test("shows no final actions on the last step when the guide has none", async () => {
    const user = userEvent.setup();
    const { container } = renderGuide(undefined, []);

    await user.click(screen.getByRole("button", { name: /Paso 3/ }));

    expect(screen.queryAllByRole("button", { name: /Siguiente/ }).length).toBe(0);
    expect(container.querySelectorAll("article footer a").length).toBe(0);
  });

  test("does not scroll an offscreen step on first render", () => {
    const rect = spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, -200));
    const scroll = spyOn(Element.prototype, "scrollIntoView").mockImplementation(() => {});
    try {
      renderGuide();
      expect(scroll).not.toHaveBeenCalled();
    } finally {
      scroll.mockRestore();
      rect.mockRestore();
    }
  });

  for (const [reduceMotion, behavior] of [[false, "smooth"], [true, "auto"]] as const) {
    test(`aligns the step at the top using ${behavior} scrolling`, async () => {
      const user = userEvent.setup();
      renderGuide();
      const card = screen.getByRole("article");
      spyOn(card, "getBoundingClientRect").mockReturnValue(new DOMRect(0, -200));
      const scroll = spyOn(card, "scrollIntoView").mockImplementation(() => {});
      const query = "(prefers-reduced-motion: reduce)";
      const media = window.matchMedia(query);
      const matchMedia = spyOn(window, "matchMedia").mockReturnValue({ ...media, matches: reduceMotion });

      try {
        await user.click(screen.getByRole("button", { name: /Siguiente/ }));

        expect(matchMedia).toHaveBeenCalledWith(query);
        expect(scroll.mock.calls).toEqual([[{ behavior, block: "start" }]]);
      } finally {
        matchMedia.mockRestore();
      }
    });
  }

  test("does not scroll when the step is already visible", async () => {
    const user = userEvent.setup();
    renderGuide();
    const card = screen.getByRole("article");
    const scroll = spyOn(card, "scrollIntoView").mockImplementation(() => {});

    await user.click(screen.getByRole("button", { name: /Siguiente/ }));

    expect(scroll).not.toHaveBeenCalled();
  });

  test("lists references when given", () => {
    renderGuide([{ id: 1, title: "Fuente", url: "https://example.org" }]);

    expect(screen.getByText("Fuente")).toBeDefined();
  });
});
