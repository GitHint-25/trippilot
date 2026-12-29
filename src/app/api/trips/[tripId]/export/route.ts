import { slug } from "@/lib/filename";
import { t } from "@/lib/i18n";
import { exportTrip } from "@/server/import";

export async function GET(_request: Request, { params }: RouteContext<"/api/trips/[tripId]/export">) {
  const data = await exportTrip((await params).tripId);
  if (!data) return new Response(t.errors.missingTitle, { status: 404 });
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${slug(String(data.trip.title))}.json"`,
    },
  });
}
