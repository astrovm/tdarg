import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export type PageHeroProps = {
  title: string;
  description?: string;
  children?: ReactNode;
  className?: string;
  overlayClassName?: string;
  containerClassName?: string;
  titleClassName?: string;
  descriptionClassName?: string;
};

// Stryker disable StringLiteral: These literals are Tailwind layout and color classes.
export function PageHero({
  title,
  description,
  children,
  className,
  overlayClassName,
  containerClassName,
  titleClassName,
  descriptionClassName,
}: PageHeroProps) {
  return (
    <div
      className={cn(
        "relative border-b bg-background",
        className,
      )}
    >
      {overlayClassName ? (
        <div className={cn("absolute inset-0", overlayClassName)} />
      ) : null}
      <div className={cn("container mx-auto px-4 py-8 sm:py-12 relative z-10", containerClassName)}>
        <h1 className={cn("text-3xl font-bold text-foreground mb-3 sm:text-4xl sm:mb-4", titleClassName)}>{title}</h1>
        {description ? (
          <p
            className={cn(
              "text-base text-muted-foreground max-w-3xl leading-relaxed sm:text-lg",
              children ? "mb-5 sm:mb-6" : null,
              descriptionClassName,
            )}
          >
            {description}
          </p>
        ) : null}
        {children}
      </div>
    </div>
  );
}
