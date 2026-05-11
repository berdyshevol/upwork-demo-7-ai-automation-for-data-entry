import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as {
    challenge?: string;
    code?: string;
  };
  if (!body.challenge || !body.challenge.startsWith("chal_")) {
    return NextResponse.json({ error: "invalid challenge" }, { status: 400 });
  }
  if (body.code !== "123456") {
    return NextResponse.json({ error: "invalid code" }, { status: 401 });
  }
  return NextResponse.json({
    sessionToken: "sess_" + Math.random().toString(36).slice(2, 12),
  });
}
