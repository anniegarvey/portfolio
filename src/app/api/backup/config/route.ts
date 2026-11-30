import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// The planner asks for the Google client ID at runtime, so setting the env
// var on the server is enough to turn Drive backup on, with no rebuild. The
// client ID is public; it identifies the app to Google and isn't a secret.
export function GET() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  return NextResponse.json(
    clientId ? { enabled: true, clientId } : { enabled: false },
  );
}
