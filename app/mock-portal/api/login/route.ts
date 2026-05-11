import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    user?: string;
    pass?: string;
  };
  if (body.user !== "demo" || body.pass !== "demo") {
    return NextResponse.json({ error: "invalid credentials" }, { status: 401 });
  }
  // Return a "challenge" that the 2FA step must echo back. A real portal would
  // tie this to a session row; we just return an opaque string.
  return NextResponse.json({ challenge: "chal_" + Date.now().toString(36) });
}
