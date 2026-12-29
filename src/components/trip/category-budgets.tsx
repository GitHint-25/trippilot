"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { Field } from "@/lib/entities";
import { t } from "@/lib/i18n";
import { formatMoney, moneyInput } from "@/lib/money";
import { saveCategoryBudgets } from "@/server/actions";
import { DialogShell, EntityForm } from "./form-dialog";
import { useTrip } from "./trip-context";

export function CategoryBudgetsButton({ budgets, total }: { budgets: Record<string, number>; total: number }) {
  const trip = useTrip()!;
  const [open, setOpen] = useState(false);
  const fields: Field[] = Object.entries(t.enums.ExpenseCategory).map(([name, label]) => ({ name, label, type: "money", half: true }));
  const allocated = Object.values(budgets).reduce((a, b) => a + b, 0);
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>{t.budget.editBudgets}</Button>
      <DialogShell
        open={open} onOpenChange={setOpen} title={t.budget.editBudgets}
        description={t.budget.allocated(formatMoney(allocated, trip.currency), formatMoney(total, trip.currency))}
      >
        <EntityForm
          fields={fields}
          values={Object.fromEntries(Object.entries(budgets).map(([k, v]) => [k, moneyInput(v)]))}
          submit={(form) => saveCategoryBudgets(trip.id, form)}
          onDone={() => setOpen(false)}
          onCancel={() => setOpen(false)}
        />
      </DialogShell>
    </>
  );
}
