import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isOwner } from "@/lib/auth";
import { parseEntry, ownerView } from "@/lib/entry";

// Owner-only edit. (No delete endpoint, by design.)
export async function PUT(req, { params }) {
  if (!isOwner()) return NextResponse.json({ error: "Owner only" }, { status: 401 });
  const { data, error } = parseEntry(await req.json());
  if (error) return NextResponse.json({ error }, { status: 400 });
  try {
    const row = await prisma.entry.update({ where: { id: params.id }, data });
    return NextResponse.json(ownerView(row));
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
