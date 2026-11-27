import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isOwner } from "@/lib/auth";
import { parseEntry, ownerView, publicView } from "@/lib/entry";

export const dynamic = "force-dynamic";

export async function GET() {
  const owner = isOwner();
  const rows = await prisma.entry.findMany({
    where: owner ? {} : { isPublic: true },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
  });
  return NextResponse.json(rows.map(owner ? ownerView : publicView));
}

export async function POST(req) {
  if (!isOwner()) return NextResponse.json({ error: "Owner only" }, { status: 401 });
  const { data, error } = parseEntry(await req.json());
  if (error) return NextResponse.json({ error }, { status: 400 });
  const row = await prisma.entry.create({ data });
  return NextResponse.json(ownerView(row));
}
