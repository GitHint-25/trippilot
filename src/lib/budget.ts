type ExpenseLike = { amountCents: number; exchangeRate: number; category: string; paidById: string | null };

/** Montant d'une dépense converti dans la devise du voyage. */
export const converted = (e: Pick<ExpenseLike, "amountCents" | "exchangeRate">) =>
  Math.round(e.amountCents * e.exchangeRate);

export function summarize(budgetCents: number, expenses: ExpenseLike[]) {
  const byCategory: Record<string, number> = {};
  const byPayer: Record<string, number> = {};
  let spent = 0;
  for (const e of expenses) {
    const value = converted(e);
    spent += value;
    byCategory[e.category] = (byCategory[e.category] ?? 0) + value;
    const payer = e.paidById ?? "";
    byPayer[payer] = (byPayer[payer] ?? 0) + value;
  }
  return { spent, remaining: budgetCents - spent, byCategory, byPayer };
}
