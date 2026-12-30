import { NextResponse } from "next/server";
import { describeVisit, VisitPingSchema } from "@/lib/energy-planner/visit";
import { countVisit } from "@/lib/energy-planner/visitTotals";

export const dynamic = "force-dynamic";

// Writes one anonymous line to the app logs each time the planner opens, so
// Render's log search shows recent visits, and adds it to the daily totals.
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    body = undefined;
  }
  const parsed = VisitPingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid visit" }, { status: 400 });
  }
  const visit = describeVisit(
    parsed.data,
    request.headers.get("user-agent") ?? "",
  );
  console.log(JSON.stringify(visit));
  try {
    await countVisit(visit);
  } catch (error) {
    // The log line above still has this visit.
    console.error("Couldn't save the planner visit total", error);
  }
  return new NextResponse(null, { status: 204 });
}
