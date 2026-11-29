import { Clock, ExternalLink, Mail, MapPin, MessageCircle, Phone, ShieldCheck } from "lucide-react";

import { Facebook, Instagram, Linkedin } from "@/components/brand-icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { isPlaceholder, normalizeSearch, parsePhones, specialistWhatsapp } from "@/lib/specialists/contact";
import type { Specialist } from "@/lib/specialists/data";
import { formatLocation, typeLabel } from "@/lib/specialists/filters";

type SocialLink = {
  url: string;
  icon: typeof Instagram;
  label: string;
};

function parseSocialLinks(socialText?: string, linkedinUrl?: string): SocialLink[] {
  const socialLinks: SocialLink[] = [];

  if (socialText) {
    const instagram = socialText.match(/@([a-zA-Z0-9._]+).*?Instagram/i);
    if (instagram) {
      socialLinks.push({
        url: `https://instagram.com/${instagram[1]}`,
        icon: Instagram,
        label: "Instagram",
      });
    }

    const facebook = socialText.match(/\/([a-zA-Z0-9._-]+).*?Facebook/i);
    if (facebook) {
      socialLinks.push({
        url: `https://facebook.com/${facebook[1]}`,
        icon: Facebook,
        label: "Facebook",
      });
    }
  }

  if (linkedinUrl) {
    socialLinks.push({ url: linkedinUrl, icon: Linkedin, label: "LinkedIn" });
  }

  return socialLinks;
}

export function SpecialistCard({ specialist }: { specialist: Specialist }) {
  const specialistType = typeLabel(specialist);
  const childrenOnly = specialist.hospital.includes("Solo niños");
  const hospital = specialist.hospital.replace(/\s*-\s*Solo niños/i, "");
  const showHospital =
    !isPlaceholder(hospital) &&
    hospital !== specialistType &&
    normalizeSearch(hospital) !== normalizeSearch(specialist.name);
  const showAddress =
    !isPlaceholder(specialist.address) &&
    specialist.address !== hospital;

  const phones = parsePhones(specialist.phone);
  const whatsapp = specialistWhatsapp(specialist);
  const emails = [specialist.email, specialist.foundationEmail].filter(
    (email): email is string => !isPlaceholder(email),
  );
  const coverages = specialist.insurance.filter((o) => !isPlaceholder(o));
  const socialLinks = parseSocialLinks(specialist.social, specialist.linkedin);
  const hasDetails =
    phones.length > 0 ||
    emails.length > 0 ||
    !isPlaceholder(specialist.hours) ||
    Boolean(specialist.appointments);

  return (
    <article className="flex h-full flex-col gap-4 rounded-lg border bg-card p-5 text-card-foreground shadow-xs">
      <div>
        <h3 className="text-lg font-semibold leading-tight">
          {specialist.name}
        </h3>
        <p className="mt-1 text-sm text-muted-foreground">
          {specialist.specialty}
        </p>
        {childrenOnly ? (
          <Badge variant="secondary" className="mt-2 text-xs">
            Solo niños
          </Badge>
        ) : null}
      </div>

      <div className="flex items-start gap-2 text-sm">
        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <div>
          <div className="font-medium">{formatLocation(specialist)}</div>
          {showHospital ? (
            <div className="text-muted-foreground">{hospital}</div>
          ) : null}
          {showAddress ? (
            <div className="text-muted-foreground">{specialist.address}</div>
          ) : null}
        </div>
      </div>

      {hasDetails ? (
        <ul className="space-y-1.5 text-sm">
          {phones.map((phone) => (
            <li key={phone.href} className="flex items-center gap-2">
              <Phone className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <a href={phone.href} className="underline-offset-4 hover:underline">
                {phone.label}
              </a>
            </li>
          ))}
          {emails.map((email) => (
            <li key={email} className="flex min-w-0 items-center gap-2">
              <Mail className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <a
                href={`mailto:${email}`}
                className="truncate underline-offset-4 hover:underline"
              >
                {email}
              </a>
            </li>
          ))}
          {!isPlaceholder(specialist.hours) ? (
            <li className="flex items-center gap-2">
              <Clock className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span>{specialist.hours}</span>
            </li>
          ) : null}
          {specialist.appointments ? (
            <li className="flex items-center gap-2">
              <Clock className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span>Turnos: {specialist.appointments}</span>
            </li>
          ) : null}
        </ul>
      ) : null}

      {coverages.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5 text-sm">
          <ShieldCheck className="h-4 w-4 text-muted-foreground" aria-label="Cobertura" />
          {coverages.map((plan) => (
            <Badge key={plan} variant="outline" className="text-xs font-normal">
              {plan}
            </Badge>
          ))}
        </div>
      ) : null}

      {whatsapp || specialist.url || socialLinks.length > 0 ? (
        <div role="group" aria-label="Enlaces de contacto" className="mt-auto flex flex-wrap gap-2 pt-1">
          {whatsapp ? (
            <Button asChild size="sm" className="h-10">
              <a href={whatsapp} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="h-4 w-4" />
                WhatsApp
              </a>
            </Button>
          ) : null}
          {specialist.url ? (
            <Button asChild size="sm" variant="outline" className="h-10">
              <a href={specialist.url} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-4 w-4" />
                Web
              </a>
            </Button>
          ) : null}
          {socialLinks.map((link) => {
            const Icon = link.icon;
            return (
              <Button key={link.url} asChild size="icon" variant="outline">
                <a
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={link.label}
                  title={link.label}
                >
                  <Icon className="h-4 w-4" />
                </a>
              </Button>
            );
          })}
        </div>
      ) : null}
    </article>
  );
}
