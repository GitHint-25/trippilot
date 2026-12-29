"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto grid max-w-md justify-items-start gap-3 px-6 py-24">
      <h1 className="text-2xl font-semibold">{t.errors.pageTitle}</h1>
      <p className="text-muted-foreground">{t.errors.pageHint}</p>
      <Button onClick={reset}>{t.errors.retry}</Button>
      <Link href="/" className="font-medium text-primary hover:underline">{t.nav.trips}</Link>
    </main>
  );
}
