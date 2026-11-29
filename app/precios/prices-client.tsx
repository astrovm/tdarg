"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  Loader2,
  Search,
} from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PageHero } from "@/components/page-hero";
import { useLivePrices } from "@/hooks/use-live-prices";
import { ALFABETA_PRICES_URL } from "@/lib/medications/alfabeta";
import type { Medication, PriceSnapshot } from "@/lib/medications/types";
import {
  brandName,
  extractMg,
  formatMedicationPresentation,
  formatPrice,
  groupByApproval,
  pricePerMg,
  priceWithCoverage,
} from "@/lib/medications/utils";
import { sectionText } from "@/lib/sections";
import { cn } from "@/lib/utils";

type SortOrder = "price" | "mg" | "name";

const SORT_LABELS: Record<SortOrder, string> = {
  price: "Menor precio",
  mg: "Menor precio por mg",
  name: "Nombre",
};

const INGREDIENT_ORDER = [
  // Stryker disable next-line StringLiteral: Removing this first key gives it index -1, which still sorts first.
  "lisdexanfetamina",
  "metilfenidato",
  "atomoxetina",
  "modafinilo",
  "armodafinilo",
  "bupropion",
];
const ALL = "all";

// Price with the PMO's 40% discount (Res. 310/2004), shown for every
// medication as an estimate
const DISCOUNT_LABEL = "-40%";

const dateTimeFormat = new Intl.DateTimeFormat("es-AR", {
  day: "numeric",
  month: "numeric",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "America/Argentina/Buenos_Aires",
});

function sortMedications(items: Medication[], sortOrder: SortOrder): Medication[] {
  const dose = (item: Medication) => extractMg(item.strength) ?? 0;
  const byName = (a: Medication, b: Medication) =>
    brandName(a.brand).localeCompare(brandName(b.brand), "es", { sensitivity: "base" }) ||
    dose(a) - dose(b);

  return [...items].sort((a, b) => {
    if (sortOrder === "price") {
      return a.price - b.price || byName(a, b);
    }
    if (sortOrder === "mg") {
      const mgA = pricePerMg(a) ?? Number.POSITIVE_INFINITY;
      const mgB = pricePerMg(b) ?? Number.POSITIVE_INFINITY;
      return mgA - mgB || byName(a, b);
    }
    return byName(a, b);
  });
}

// Stryker disable StringLiteral: The column widths and row class names are visual styles.
const COLUMNS = "md:grid-cols-[1fr_8rem_7rem_8rem]";

function MedicationPriceRow({ medication }: { medication: Medication }) {
  const perMg = pricePerMg(medication);
  const coverage = formatPrice(priceWithCoverage(medication.price), { decimals: 0 });

  return (
    <li className={cn("grid grid-cols-[1fr_auto] gap-x-4 px-4 py-3 md:items-center", COLUMNS)}>
      <div className="min-w-0">
        <div className="font-semibold leading-tight">
          {brandName(medication.brand)} {medication.strength}
        </div>
        <div className="text-sm text-muted-foreground">
          {formatMedicationPresentation(medication)}
        </div>
      </div>
      <div className="text-right">
        <div className={cn("text-lg font-bold tabular-nums", sectionText.prices)}>
          {formatPrice(medication.price, { decimals: 0 })}
        </div>
        <div className="text-sm text-muted-foreground tabular-nums md:hidden">
          {DISCOUNT_LABEL}: {coverage}
        </div>
      </div>
      <div className="hidden text-right text-sm tabular-nums md:block">
        {perMg ? formatPrice(perMg) : null}
      </div>
      <div className="hidden text-right text-sm tabular-nums md:block">
        <span className="sr-only">{DISCOUNT_LABEL}: </span>
        {coverage}
      </div>
    </li>
  );
}
// Stryker restore StringLiteral

function PriceGroup({
  title,
  groups,
}: {
  title: string;
  groups: Array<[string, Medication[]]>;
}) {
  if (groups.length === 0) {
    return null;
  }

  return (
    <section className="space-y-5">
      <h2 className="text-2xl font-bold text-foreground">{title}</h2>

      {groups.map(([ingredient, meds]) => (
        <div key={ingredient}>
          <h3 className={
            // Stryker disable next-line StringLiteral: Heading styling only.
            `mb-2 text-lg font-semibold capitalize ${sectionText.prices}`
          }>
            {ingredient}
          </h3>
          <div className="overflow-hidden rounded-lg border bg-card">
            <div
              className={cn(
                // Stryker disable next-line StringLiteral: Desktop column heading layout only.
                "hidden gap-x-4 border-b bg-muted/40 px-4 py-2 text-xs font-medium uppercase tracking-wide text-muted-foreground md:grid",
                COLUMNS,
              )}
              aria-hidden="true"
            >
              <span>Medicamento</span>
              <span className="text-right">Precio</span>
              <span className="text-right">Por mg</span>
              <span className="text-right">{DISCOUNT_LABEL}</span>
            </div>
            <ul className="divide-y">
              {meds.map((medication) => (
                <MedicationPriceRow key={medication.code} medication={medication} />
              ))}
            </ul>
          </div>
        </div>
      ))}
    </section>
  );
}

function sortIngredientGroups(entries: Array<[string, Medication[]]>) {
  // groupByApproval only returns the distinct names in INGREDIENT_ORDER.
  return entries.sort(([a], [b]) => INGREDIENT_ORDER.indexOf(a) - INGREDIENT_ORDER.indexOf(b));
}

export function PricesClient({ initial }: { initial: PriceSnapshot }) {
  const [query, setQuery] = useState("");
  const [ingredient, setIngredient] = useState(ALL);
  const [dose, setDose] = useState(ALL);
  const [sortOrder, setSortOrder] = useState<SortOrder>("price");
  const { data: medications, updatedAt, stale, loading } =
    useLivePrices(initial);

  const medicationsByIngredient = useMemo(() => {
    const { stimulants, nonStimulants, offLabel } = groupByApproval(medications);
    return new Map(sortIngredientGroups(Object.entries({ ...stimulants, ...nonStimulants, ...offLabel })));
  }, [medications]);

  const selectedMedications = medicationsByIngredient.get(ingredient);
  if (ingredient !== ALL && selectedMedications === undefined) {
    // Reset before React commits this render, even if another ingredient has the same dose.
    setIngredient(ALL);
    setDose(ALL);
  }
  const byIngredient = selectedMedications ?? medications;

  const availableDoses = useMemo(() => {
    const values = new Set<number>();
    for (const med of byIngredient) {
      const mg = extractMg(med.strength);
      if (mg) values.add(mg);
    }
    return [...values].sort((a, b) => a - b);
  }, [byIngredient]);

  const activeDose = availableDoses.includes(Number(dose)) ? dose : ALL;

  const grouped = useMemo(() => {
    const queryLower = query.trim().toLowerCase();
    const filtered = byIngredient.filter((med) => {
      const matchesQuery =
        !queryLower ||
        med.name.toLowerCase().includes(queryLower) ||
        med.brand.toLowerCase().includes(queryLower) ||
        med.laboratory.toLowerCase().includes(queryLower);
      const matchesDose =
        activeDose === ALL || extractMg(med.strength) === Number(activeDose);
      return matchesQuery && matchesDose;
    });

    return {
      total: filtered.length,
      groups: groupByApproval(sortMedications(filtered, sortOrder)),
    };
  }, [byIngredient, query, activeDose, sortOrder]);

  return (
    <>
      <PageHero
        title="Precios de medicamentos"
        description="Compará precio, precio por mg y estimación con cobertura."
      >
        <div className="relative">
          <Search
            className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            placeholder="Buscá medicamento, marca o laboratorio"
            aria-label="Buscar medicamento, marca o laboratorio"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-11 rounded-lg pl-12"
          />
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          <Select
            value={ingredient}
            onValueChange={(value) => {
              // A dose picked for another medication would otherwise stay
              // hidden and come back when switching to all medications
              setIngredient(value);
              setDose(ALL);
            }}
          >
            <SelectTrigger className="col-span-2 h-10 rounded-lg sm:col-span-1" aria-label="Medicamento">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Todos los medicamentos</SelectItem>
              {Array.from(medicationsByIngredient.keys(), (key) => (
                <SelectItem key={key} value={key} className="capitalize">
                  {key}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={activeDose} onValueChange={setDose}>
            <SelectTrigger className="h-10 rounded-lg" aria-label="Dosis">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Todas las dosis</SelectItem>
              {availableDoses.map((mg) => (
                <SelectItem key={mg} value={String(mg)}>
                  {mg} mg
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={sortOrder} onValueChange={(value) => setSortOrder(value as SortOrder)}>
            <SelectTrigger className="h-10 rounded-lg" aria-label="Ordenar por">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(SORT_LABELS) as SortOrder[]).map((key) => (
                <SelectItem key={key} value={key}>
                  {SORT_LABELS[key]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {medications.length > 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            Precios de{" "}
            <a
              href={ALFABETA_PRICES_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 hover:text-foreground"
            >
              Alfa Beta
            </a>
            , {dateTimeFormat.format(new Date(updatedAt))}
          </p>
        ) : null}
      </PageHero>

      <main className="container mx-auto px-4 py-8">
        {stale && medications.length > 0 && (
          <Alert className="mb-6 border bg-card">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              No pudimos actualizar los precios con Alfa Beta. Mostramos los
              últimos precios que conseguimos.
            </AlertDescription>
          </Alert>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
            Cargando precios...
          </div>
        ) : medications.length === 0 ? (
          <Alert variant="destructive" className="border bg-card">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              No pudimos conseguir los precios de Alfa Beta en este momento.
              Probá de nuevo en unos minutos.
            </AlertDescription>
          </Alert>
        ) : grouped.total === 0 ? (
          <p className="py-10 text-center text-muted-foreground">
            No se encontraron medicamentos que coincidan con lo que buscaste.
          </p>
        ) : (
          <div className="space-y-10">
            <PriceGroup
              title="Estimulantes"
              groups={sortIngredientGroups(Object.entries(grouped.groups.stimulants))}
            />
            <PriceGroup
              title="No estimulantes"
              groups={sortIngredientGroups(Object.entries(grouped.groups.nonStimulants))}
            />
            <PriceGroup
              title="Uso off-label"
              groups={sortIngredientGroups(Object.entries(grouped.groups.offLabel))}
            />
          </div>
        )}
      </main>
    </>
  );
}
