import { splitBullet } from "@/lib/legislation";
import type { Metadata } from "next";
import { BookOpen, ReceiptText } from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Header } from "@/components/header";
import { PageHero } from "@/components/page-hero";
import { References } from "@/components/references";
import { sectionAccent, sectionText } from "@/lib/sections";

export const metadata: Metadata = {
  title: "Legislación: receta y cobertura de medicamentos para TDAH",
  description:
    "Por qué sigue siendo difícil conseguir estimulantes en Argentina: receta oficial de Lista II, receta electrónica y cobertura PMO de medicamentos para TDAH.",
  alternates: { canonical: "/legislacion" },
};

// Stryker disable StringLiteral: Topic labels and paragraphs are editorial copy.
const laws = [
  {
    label: "Receta",
    icon: ReceiptText,
    heading: "Por qué sigue siendo difícil conseguir estimulantes",
    description:
      "Metilfenidato y lisdexanfetamina están en Lista II de la Ley 19.303. Esa ley no los trata como una receta común: exige un circuito oficial de control entre médico, farmacia y autoridad sanitaria. La normativa nacional ya ordenó llevar ese circuito a receta electrónica, pero para Lista II todavía depende de que jurisdicciones, plataformas, repositorios y farmacias estén adaptados.",
    keyPoints: [
      "Circuito original: Ley 19.303 exige formulario oficial por triplicado: una parte queda en farmacia, otra va a la autoridad sanitaria y otra queda con el médico.",
      "Circuito digital: Resolución 2214/2025 exige receta electrónica para medicamentos de expendio legalmente restringido, con plataforma registrada, repositorio, CUIR, firma, REFEPS, libro digital y acceso para fiscalización.",
      "Plazo vencido: El plazo nacional de adecuación para Lista II ya venció, pero eso no significa que el circuito funcione en cada farmacia.",
      "Problema para el paciente: Si el circuito digital no está operativo, la farmacia vuelve al papel oficial. El costo lo paga el paciente: más trámites, demoras y riesgo de quedarse sin medicación.",
    ],
    jurisdictions: [
      { label: "Nación", body: "Define el estándar digital y la obligación de receta electrónica para estos medicamentos." },
      { label: "Jurisdicción local", body: "Debe adaptar permisos, fiscalización, registros y reglas para que el circuito digital reemplace al recetario físico." },
      { label: "Farmacia/plataforma", body: "Tiene que poder validar la receta, registrarla, archivarla y dejarla disponible para control sanitario." },
    ],
  },
  {
    label: "Cobertura",
    icon: BookOpen,
    heading: "Por qué la cobertura no llega al 70%",
    description:
      "El PMO no cubre “TDAH” como diagnóstico: cubre medicamentos concretos dentro de listados, porcentajes y precios de referencia. En la Resolución 310/2004, metilfenidato figura con cobertura del 40%. El 70% está reservado para medicamentos destinados a patologías crónicas prevalentes incluidas en ese esquema; TDAH no está reconocido legalmente como crónico para esa cobertura.",
    keyPoints: [
      "Metilfenidato: Figura en PMO con 40%, no 70%.",
      "Lisdexanfetamina y atomoxetina: No aparecen en la Resolución 310/2004; si tienen cobertura, depende del plan o vademécum del financiador.",
      "Uso crónico: Que el tratamiento sea continuo no convierte legalmente al medicamento en cobertura obligatoria del 70%.",
      "Precio de referencia: El porcentaje puede aplicarse sobre precio de referencia o reglas del plan, no necesariamente sobre el precio final de farmacia.",
      "Reclamos: Se puede reclamar una negativa o pedir revisión, pero la norma citada no obliga a cubrir TDAH al 70%.",
    ],
    jurisdictions: [
      { label: "PMO", body: "Define el piso obligatorio para medicamentos listados." },
      { label: "Financiador", body: "Aplica vademécum, precios de referencia y reglas de plan sobre ese piso." },
      { label: "Paciente", body: "Puede pedir explicación por escrito de una negativa, pero no hay garantía legal de 70% para TDAH en esta norma." },
    ],
  },
];

// Stryker restore StringLiteral

// Stryker disable StringLiteral: Bibliographic copy is editorial. Still mutate the destination URLs.
const documentationSources = {
  sources: [
    {
      title: "Ley 19.303 - Psicotrópicos",
      description: "Régimen legal de psicotrópicos y formularios oficiales.",
      reference: "InfoLeg",
      // Stryker restore next-line StringLiteral
      url: "https://servicios.infoleg.gob.ar/infolegInternet/anexos/20000-24999/20966/texact.htm",
    },
    {
      title: "Ley 27.553 - Recetas electrónicas o digitales",
      description: "Marco nacional para prescripción y dispensación electrónica o digital.",
      reference: "InfoLeg",
      // Stryker restore next-line StringLiteral
      url: "https://servicios.infoleg.gob.ar/infolegInternet/anexos/340000-344999/340919/texact.htm",
    },
    {
      title: "Decreto 98/2023 - Reglamentación Ley 27.553",
      description: "Reglamentación original de receta electrónica o digital.",
      reference: "InfoLeg",
      // Stryker restore next-line StringLiteral
      url: "https://servicios.infoleg.gob.ar/infolegInternet/anexos/380000-384999/380005/norma.htm",
    },
    {
      title: "Decreto 345/2024 - Receta electrónica",
      description: "Modifica la reglamentación y define obligatoriedad según adhesión jurisdiccional.",
      reference: "InfoLeg",
      // Stryker restore next-line StringLiteral
      url: "https://servicios.infoleg.gob.ar/infolegInternet/anexos/395000-399999/398297/norma.htm",
    },
    {
      title: "Resolución 2214/2025 - Receta electrónica",
      description: "Define alcance técnico, repositorios, CUIR y subtipos de prescripción.",
      reference: "Ministerio de Salud",
      // Stryker restore next-line StringLiteral
      url: "https://www.argentina.gob.ar/normativa/nacional/resoluci%C3%B3n-2214-2025-415349/texto",
    },
    {
      title: "Disposición 1/2025 - Sistemas de información sanitaria",
      description: "Requisitos técnicos para plataformas, repositorios e interoperabilidad.",
      reference: "Ministerio de Salud",
      // Stryker restore next-line StringLiteral
      url: "https://www.argentina.gob.ar/normativa/nacional/disposici%C3%B3n-1-2025-415504/texto",
    },
    {
      title: "PBA Resolución 140/2025",
      description: "Reglas provinciales sobre comprobantes de validación y formularios oficiales.",
      reference: "Normas PBA",
      // Stryker restore next-line StringLiteral
      url: "https://normas.gba.gob.ar/documentos/BMaJDOca.pdf",
    },
    {
      title: "CABA Ley 6439",
      description: "Receta papel, electrónica y digital en CABA; exclusión de circuitos especiales.",
      reference: "Boletín Oficial CABA",
      // Stryker restore next-line StringLiteral
      url: "https://boletinoficial.buenosaires.gob.ar/normativaba/norma/564546",
    },
    {
      title: "Resolución 310/2004 - Cobertura de medicamentos",
      description: "Cobertura PMO para medicamentos ambulatorios y de uso crónico.",
      reference: "Ministerio de Salud",
      // Stryker restore next-line StringLiteral
      url: "https://www.argentina.gob.ar/normativa/nacional/resoluci%C3%B3n-310-2004-94218/texto",
    },
  ],
};

// Stryker restore StringLiteral

// Stryker disable StringLiteral: Only visual classes and spacing use string expressions in this view.
export default function LegislationPage() {
  const references = documentationSources.sources.map((source, index) => ({
    id: index + 1,
    title: source.title,
    description: source.description,
    year: source.reference,
    url: source.url,
  }));

  return (
    <div className="min-h-screen bg-muted/30">
      <Header />

      <PageHero
        title="Leyes sobre TDAH en Argentina"
        description="Receta y cobertura de medicación."
        containerClassName="max-w-4xl"
      />

      <main className="container mx-auto max-w-4xl px-4 py-8">
        <div className="space-y-4">
          {laws.map((law) => {
            const Icon = law.icon;

            return (
            <Card
              key={law.heading}
              className="overflow-hidden bg-card border shadow-xs"
            >
              <CardHeader className="pb-3">
                <div className="flex gap-3">
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${sectionAccent.legislation}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className={`mb-1 text-xs font-medium uppercase tracking-wide ${sectionText.legislation}`}>
                      {law.label}
                    </div>
                    <CardTitle className="text-xl text-foreground leading-snug" role="heading" aria-level={2}>
                      {law.heading}
                    </CardTitle>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <p className="mb-4 max-w-4xl text-base leading-7 text-foreground/80">
                  {law.description}
                </p>

                <div className="rounded-md border bg-muted/40 p-4">
                  <div className={`mb-3 text-xs font-medium uppercase tracking-wide ${sectionText.legislation}`}>
                    Puntos clave
                  </div>
                  <ul className="grid grid-cols-1 gap-3 text-[15px]">
                    {law.keyPoints.map((point) => {
                      const bullet = splitBullet(point);

                      return (
                        <li key={point} className="flex items-start gap-3">
                          <div className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-amber-500" />
                          <span className="leading-relaxed text-foreground/80">
                            {bullet.label && (
                              <strong className="text-foreground">
                                {bullet.label}:{" "}
                              </strong>
                            )}
                            {bullet.body}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                </div>

                <div className="mt-4 grid gap-3 md:grid-cols-3">
                  {law.jurisdictions.map(({ label, body }) => (
                    <div
                      key={label}
                      className="rounded-md bg-muted/35 p-3 text-sm leading-relaxed"
                    >
                      <div className="mb-1 font-semibold text-foreground">{label}</div>
                      <p className="text-muted-foreground">{body}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
            );
          })}
        </div>

        <References references={references} />
      </main>
    </div>
  );
}
