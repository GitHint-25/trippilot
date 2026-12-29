import Link from "next/link";
import { t } from "@/lib/i18n";

export default function NotFound() {
  return (
    <main className="mx-auto grid max-w-md gap-3 px-6 py-24">
      <h1 className="text-2xl font-semibold">{t.errors.missingTitle}</h1>
      <p className="text-muted-foreground">{t.errors.missingHint}</p>
      <Link href="/" className="font-medium text-primary hover:underline">{t.nav.trips}</Link>
    </main>
  );
}
