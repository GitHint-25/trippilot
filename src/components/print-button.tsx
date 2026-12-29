"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { t } from "@/lib/i18n";

export const PrintButton = () => (
  <Button onClick={() => window.print()}><Printer aria-hidden />{t.print.action}</Button>
);
