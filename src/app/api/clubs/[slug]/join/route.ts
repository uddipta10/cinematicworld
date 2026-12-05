import { route, HttpError } from "@/lib/api";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";

type Ctx = { params: Promise<{ slug: string }> };

// POST /api/clubs/:slug/join  -> toggles membership
export const POST = route(async (_req: Request, { params }: Ctx) => {
  const user = await requireUser();
  const { slug } = await params;
  const club = await db.club.findUnique({ where: { slug } });
  if (!club) throw new HttpError(404, "Club not found");
  const key = { clubId_userId: { clubId: club.id, userId: user.id } };
  const existing = await db.clubMember.findUnique({ where: key });
  if (existing?.role === "OWNER") throw new HttpError(400, "Owners can't leave their own club");
  if (existing) await db.clubMember.delete({ where: key });
  else await db.clubMember.create({ data: { clubId: club.id, userId: user.id } });
  return { joined: !existing };
});
