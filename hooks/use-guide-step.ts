"use client";

import { useCallback, useEffect, useState } from "react";

const PARAM = "paso";

function readStep(totalSteps: number) {
  const value = Number(new URLSearchParams(window.location.search).get(PARAM));
  // Step 1 is also the fallback for a missing or invalid parameter.
  return Number.isInteger(value) && value >= 2 && value <= totalSteps ? value : 1;
}

// The current step lives in the URL (?paso=2) so it can be shared, survives a
// reload, and the browser Back button returns to the previous step.
export function useGuideStep(totalSteps: number) {
  const [currentStep, setCurrentStep] = useState(1);

  useEffect(() => {
    const sync = () => setCurrentStep(readStep(totalSteps));
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, [totalSteps]);

  const goTo = useCallback(
    (step: number) => {
      const target = Math.min(Math.max(step, 1), totalSteps);
      if (target === readStep(totalSteps)) {
        return;
      }

      const url = new URL(window.location.href);
      if (target === 1) {
        url.searchParams.delete(PARAM);
      } else {
        url.searchParams.set(PARAM, String(target));
      }
      // Stryker disable next-line StringLiteral: The browser ignores the legacy title argument.
      window.history.pushState(null, "", url);
      setCurrentStep(target);
    },
    [totalSteps],
  );

  return { currentStep, goTo } as const;
}
