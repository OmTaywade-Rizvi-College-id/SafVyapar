import App from "@/components/App";
import { prisma } from "@/lib/prisma";
import { isOwner } from "@/lib/auth";
import { ownerView, publicView } from "@/lib/entry";

export const dynamic = "force-dynamic";

export default async function Page() {
  const owner = isOwner();
  const rows = await prisma.entry.findMany({
    where: owner ? {} : { isPublic: true },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
  });
  return <App owner={owner} initial={rows.map(owner ? ownerView : publicView)} />;
}
