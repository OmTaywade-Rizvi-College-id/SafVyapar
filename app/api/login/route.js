import { NextResponse } from "next/server";
import { makeToken } from "@/lib/auth";

export async function POST(req) {
  const { pin } = await req.json().catch(() => ({}));
  if (!process.env.OWNER_PIN || String(pin) !== process.env.OWNER_PIN)
    return NextResponse.json({ error: "Wrong PIN" }, { status: 401 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set("sv_auth", makeToken(), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 30 * 24 * 3600 });
  return res;
}
