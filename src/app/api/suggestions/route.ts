import { NextResponse } from "next/server";
import {
  createRateLimiter,
  fileSuggestion,
  parseSuggestion,
} from "@/lib/suggestions/fileSuggestion";

export const dynamic = "force-dynamic";

// The form is public and files issues with Annie's token, so each visitor
// gets a handful per hour. Kept in memory: it resets on each deploy.
const allow = createRateLimiter(5, 60 * 60 * 1000);

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0] ?? "";
  if (!allow(ip, Date.now())) {
    return NextResponse.json(
      { error: "Too many suggestions. Please try again later." },
      { status: 429 },
    );
  }

  const body = await request.json().catch(() => null);
  // Bots fill every field, people never see this one. Pretend it worked.
  if (body?.website) {
    return NextResponse.json({ number: 0, url: "" }, { status: 201 });
  }
  const suggestion = parseSuggestion(body);
  if (!suggestion) {
    return NextResponse.json(
      { error: "Add a title and a description." },
      { status: 400 },
    );
  }

  const token = process.env.GITHUB_ISSUES_TOKEN;
  if (!token) {
    return NextResponse.json(
      { error: "Suggestions aren't set up yet." },
      { status: 503 },
    );
  }

  const issue = await fileSuggestion(suggestion, { token });
  if (!issue) {
    return NextResponse.json(
      { error: "GitHub didn't accept the suggestion. Please try again." },
      { status: 502 },
    );
  }
  return NextResponse.json(issue, { status: 201 });
}
