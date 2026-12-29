import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import { t } from "@/lib/i18n";
import { OfflineSupport } from "@/components/offline-support";
import "./globals.css";

const body = Figtree({ variable: "--font-body", subsets: ["latin", "latin-ext"] });
const display = Bricolage_Grotesque({ variable: "--font-display", subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  title: { default: t.app.name, template: `%s · ${t.app.name}` },
  description: t.app.description,
  robots: { index: false },
};

export const viewport: Viewport = { themeColor: "#f5f8f9" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${body.variable} ${display.variable} h-full antialiased`}>
      <body className="min-h-full">
        <OfflineSupport />
        {children}
      </body>
    </html>
  );
}
