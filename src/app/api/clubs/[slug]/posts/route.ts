import { z } from "zod";
import { route, HttpError } from "@/lib/api";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";

type Ctx = { params: Promise<{ slug: string }> };
const Body = z.object({ body: z.string().trim().min(1).max(2000) });

// POST /api/clubs/:slug/posts  { body }  (members only; attaches to the current pick)
export const POST = route(async (req: Request, { params }: Ctx) => {
  const user = await requireUser();
  const { slug } = await params;
  const club = await db.club.findUnique({ where: { slug } });
  if (!club) throw new HttpError(404, "Club not found");
  const member = await db.clubMember.findUnique({ where: { clubId_userId: { clubId: club.id, userId: user.id } } });
  if (!member) throw new HttpError(403, "Join the club to post");
  const pick = await db.clubPick.findFirst({ where: { clubId: club.id }, orderBy: { discussAt: "desc" } });
  const { body } = Body.parse(await req.json());
  const p = await db.clubPost.create({ data: { clubId: club.id, pickId: pick?.id, userId: user.id, body } });
  return { id: p.id };
});
