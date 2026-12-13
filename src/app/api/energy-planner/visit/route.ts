import { NextResponse } from "next/server";
import { describeVisit, VisitPingSchema } from "@/lib/energy-planner/visit";

export const dynamic = "force-dynamic";

// Writes one anonymous line to the app logs each time the planner opens, so
// Render's log search can count visits. Nothing is stored.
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
  console.log(
    JSON.stringify(
      describeVisit(parsed.data, request.headers.get("user-agent") ?? ""),
    ),
  );
  return new NextResponse(null, { status: 204 });
}
