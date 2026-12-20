import type { ReactNode } from "react";
import { Link } from "wouter";
import { Languages } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Impaginazione comune di Privacy Policy e Termini. */
export function LegalPage({
  title,
  updated,
  switchHref,
  switchLabel,
  children,
}: {
  title: string;
  updated: string;
  switchHref: string;
  switchLabel: string;
  children: ReactNode;
}) {
  return (
    <div className="h-full overflow-y-auto" data-notr>
      <article className="max-w-3xl mx-auto px-5 py-6 pb-20 text-[15px] leading-relaxed">
        <header className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold">{title}</h1>
            <p className="text-sm text-muted-foreground mt-1">{updated}</p>
          </div>
          <Link href={switchHref}>
            <Button variant="outline" size="sm" data-testid="button-switch-language">
              <Languages className="h-4 w-4 mr-2" />
              {switchLabel}
            </Button>
          </Link>
        </header>
        <div className="space-y-7">{children}</div>
      </article>
    </div>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="space-y-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1 [&_a]:underline">{children}</div>
    </section>
  );
}

/** Valore da completare: se manca, mostra un segnaposto ben visibile. */
export function Fill({ value, label }: { value: string | null; label: string }) {
  if (value) return <>{value}</>;
  return (
    <mark className="rounded bg-yellow-200 px-1 text-black" data-testid="legal-placeholder">
      [{label}]
    </mark>
  );
}
