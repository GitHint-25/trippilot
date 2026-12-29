import { Download } from "lucide-react";
import type { Metadata } from "next";
import { CategoryBudgetsButton } from "@/components/trip/category-budgets";
import { AddButton, ItemActions } from "@/components/trip/item-actions";
import { EmptyState, PageHeader } from "@/components/trip/page-header";
import { Button } from "@/components/ui/button";
import { converted, summarize } from "@/lib/budget";
import { formatDate } from "@/lib/dates";
import { t } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import { getCategoryBudgets, getExpenses, getTrip } from "@/server/queries";

export const metadata: Metadata = { title: t.nav.budget };

export default async function BudgetPage({ params }: PageProps<"/trips/[tripId]/budget">) {
  const { tripId } = await params;
  const [trip, expenses, categoryBudgets] = await Promise.all([
    getTrip(tripId), getExpenses(tripId), getCategoryBudgets(tripId),
  ]);
  const { spent, remaining, byCategory, byPayer } = summarize(trip.budgetCents, expenses);
  const budgets = Object.fromEntries(categoryBudgets.map((b) => [b.category, b.amountCents]));
  const names = new Map(trip.participants.map((p) => [p.id, p.name]));
  const money = (cents: number) => formatMoney(cents, trip.currency);
  // Échelle commune : les longueurs se comparent d'une catégorie à l'autre.
  const scale = Math.max(1, ...Object.values(byCategory), ...Object.values(budgets));

  return (
    <>
      <PageHeader title={t.nav.budget}>
        <Button variant="outline" asChild>
          <a href={`/api/trips/${tripId}/expenses`} download><Download aria-hidden />{t.budget.exportCsv}</a>
        </Button>
        <AddButton entity="expense" />
      </PageHeader>

      <dl className="mb-8 flex flex-wrap gap-x-12 gap-y-4">
        {[
          [t.budget.spent, money(spent)],
          [t.budget.planned, money(trip.budgetCents)],
          [remaining < 0 ? t.budget.over : t.budget.remaining, money(Math.abs(remaining))],
        ].map(([label, value], i) => (
          <div key={label}>
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className={cn("text-3xl font-semibold", i === 2 && remaining < 0 && "text-destructive")}>{value}</dd>
          </div>
        ))}
      </dl>

      <div className="mb-10 grid gap-10 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">{t.budget.byCategory}</h2>
            <CategoryBudgetsButton budgets={budgets} total={trip.budgetCents} />
          </div>
          <ul className="grid gap-4">
            {Object.entries(t.enums.ExpenseCategory).map(([key, label]) => {
              const value = byCategory[key] ?? 0;
              const budget = budgets[key] ?? 0;
              const over = budget > 0 && value > budget;
              return (
                <li key={key}>
                  <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
                    <span className="font-medium">{label}</span>
                    <span>
                      <span className="font-semibold tabular-nums">{money(value)}</span>{" "}
                      <span className="text-muted-foreground">
                        {budget ? t.budget.ofBudget(money(budget)) : t.budget.noCategoryBudget}
                      </span>
                      {over && <span className="ml-1 font-medium text-destructive">({t.budget.over.toLowerCase()})</span>}
                    </span>
                  </div>
                  {/* Fond clair : le budget. Barre pleine : le dépensé. */}
                  <div aria-hidden className="relative h-3">
                    <div className="absolute inset-y-0 left-0 rounded-r bg-secondary" style={{ width: `${(budget / scale) * 100}%` }} />
                    <div className={cn("absolute inset-y-0 left-0 rounded-r", over ? "bg-destructive" : "bg-primary")} style={{ width: `${(value / scale) * 100}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
        <section>
          <h2 className="mb-4 text-lg font-semibold">{t.budget.byPerson}</h2>
          <dl className="grid gap-2 text-sm">
            {Object.entries(byPayer).sort((a, b) => b[1] - a[1]).map(([id, value]) => (
              <div key={id} className="flex justify-between gap-3">
                <dt>{names.get(id) ?? t.budget.unknownPayer}</dt>
                <dd className="font-semibold tabular-nums">{money(value)}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      <h2 className="text-lg font-semibold">{t.budget.expenses}</h2>
      <p className="mb-3 text-sm text-muted-foreground">{t.budget.scope}</p>
      {expenses.length === 0 ? (
        <EmptyState title={t.budget.empty}><p className="text-sm text-muted-foreground">{t.budget.emptyHint}</p></EmptyState>
      ) : (
        <ul className="divide-y border-y">
          {expenses.map((e) => {
            const name = e.note || t.enums.ExpenseCategory[e.category];
            return (
              <li key={e.id} className="flex items-center gap-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{name}</p>
                  <p className="flex flex-wrap gap-x-3 text-sm text-muted-foreground">
                    <span>{formatDate(e.date)}</span>
                    {e.note && <span>{t.enums.ExpenseCategory[e.category]}</span>}
                    {e.paidById && <span>{t.budget.paidBy} {names.get(e.paidById)}</span>}
                    {e.tag && <span>#{e.tag}</span>}
                  </p>
                </div>
                <div className="text-right tabular-nums">
                  <p className="font-semibold">{money(converted(e))}</p>
                  {e.currency !== trip.currency && <p className="text-sm text-muted-foreground">{formatMoney(e.amountCents, e.currency)}</p>}
                </div>
                <ItemActions entity="expense" item={e} name={name} />
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
