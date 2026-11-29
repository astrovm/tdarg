"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";

import { Header } from "@/components/header";
import { PageHero } from "@/components/page-hero";
import { SpecialistCard } from "@/components/specialist-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import specialists from "@/lib/specialists/data";
import {
  matchesProvince,
  matchesQuery,
  provinceOptions,
  specialtyOptions,
  UNKNOWN_PROVINCE,
} from "@/lib/specialists/filters";

const PAGE_SIZE = 20;

const provinces = provinceOptions(specialists);
const specialties = specialtyOptions(specialists);

export default function SpecialistsPage() {
  const [query, setQuery] = useState("");
  const [province, setProvince] = useState("all");
  const [specialty, setSpecialty] = useState("all");
  const [limit, setLimit] = useState(PAGE_SIZE);

  const filteredSpecialists = useMemo(() => {
    return specialists.filter(
      (specialist) =>
        matchesQuery(specialist, query) &&
        matchesProvince(specialist, province) &&
        (specialty === "all" || specialist.specialty === specialty),
    );
  }, [query, province, specialty]);

  const visible = filteredSpecialists.slice(0, limit);
  const remaining = filteredSpecialists.length - visible.length;

  const resetLimit = () => setLimit(PAGE_SIZE);

  return (
    <div className="min-h-screen bg-muted/30">
      <Header />

      <PageHero
        title="Especialistas en TDAH"
        description="Profesionales que diagnostican y tratan TDAH en Argentina. Filtrá por ubicación y especialidad."
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="relative">
            <Search
              className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              placeholder="Nombre, ciudad, provincia u hospital"
              aria-label="Buscar por nombre, ciudad, provincia u hospital"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                resetLimit();
              }}
              className="h-11 rounded-lg pl-12"
            />
          </div>
          <Select
            value={province}
            onValueChange={(value) => {
              setProvince(value);
              resetLimit();
            }}
          >
            <SelectTrigger className="h-11 rounded-lg" aria-label="Provincia">
              <SelectValue placeholder="Elegí una provincia" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas las provincias</SelectItem>
              {provinces.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label} ({option.count})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={specialty}
            onValueChange={(value) => {
              setSpecialty(value);
              resetLimit();
            }}
          >
            <SelectTrigger className="h-11 rounded-lg" aria-label="Especialidad">
              <SelectValue placeholder="Especialidad" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas las especialidades</SelectItem>
              {specialties.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label} ({option.count})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          Datos de fuentes públicas: confirmá antes de pedir turno. ¿Sos
          profesional y querés corregir tus datos?{
            // Stryker disable next-line StringLiteral: Visual space before the editor contact link.
            " "
          }
          <a
            href="https://github.com/astrovm/tdarg/issues/new"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-4 hover:text-foreground"
          >
            Avisanos
          </a>
          .
        </p>
      </PageHero>

      <main className="container mx-auto px-4 py-8">
        <h2 className="sr-only">Resultados</h2>
        <p className="mb-6 text-sm text-muted-foreground" aria-live="polite">
          <span className="font-semibold text-foreground">
            {filteredSpecialists.length}
          </span>{" "}
          especialista{filteredSpecialists.length !== 1 ? "s" : ""}
          {province === UNKNOWN_PROVINCE
            ? " con ubicación a confirmar"
            : province !== "all" && ` en ${province}`}
        </p>

        {filteredSpecialists.length > 0 ? (
          <>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {visible.map((specialist) => (
                <SpecialistCard
                  key={`${specialist.name}-${specialist.city}-${specialist.hospital}`}
                  specialist={specialist}
                />
              ))}
            </div>

            {remaining > 0 ? (
              <div className="mt-8 flex justify-center">
                <Button
                  variant="outline"
                  className="h-11"
                  onClick={() => setLimit((current) => current + PAGE_SIZE)}
                >
                  Ver {Math.min(remaining, PAGE_SIZE)} más ({remaining} restantes)
                </Button>
              </div>
            ) : null}
          </>
        ) : (
          <div className="rounded-lg border bg-card px-6 py-12 text-center">
            <Search className="mx-auto mb-4 h-12 w-12 text-muted-foreground" aria-hidden="true" />
            <h2 className="text-lg font-medium">No encontramos especialistas</h2>
            <p className="mb-4 text-muted-foreground">Probá con otros filtros</p>
            <Button
              onClick={() => {
                setQuery("");
                setProvince("all");
                setSpecialty("all");
              }}
            >
              Limpiar filtros
            </Button>
          </div>
        )}
      </main>
    </div>
  );
}
