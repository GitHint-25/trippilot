import { converted } from "@/lib/budget";
import { toCsv } from "@/lib/csv";
import { slug } from "@/lib/filename";
import { t } from "@/lib/i18n";
import { getExpenses, getTrip } from "@/server/queries";

export async function GET(_request: Request, { params }: RouteContext<"/api/trips/[tripId]/expenses">) {
  const { tripId } = await params;
  const [trip, expenses] = await Promise.all([getTrip(tripId), getExpenses(tripId)]);
  const names = new Map(trip.participants.map((p) => [p.id, p.name]));
  const f = t.fields;
  const csv = toCsv([
    [f.date, f.category, f.note, f.tag, f.paidBy, f.amount, f.currency, f.rate, `${f.amount} (${trip.currency})`],
    ...expenses.toReversed().map((e) => [
      e.date, t.enums.ExpenseCategory[e.category], e.note ?? "", e.tag ?? "", names.get(e.paidById ?? "") ?? "",
      e.amountCents / 100, e.currency, e.exchangeRate, converted(e) / 100,
    ]),
  ]);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="depenses-${slug(trip.title)}.csv"`,
    },
  });
}
