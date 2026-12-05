import { z } from "zod";
import { route, HttpError } from "@/lib/api";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";

type Ctx = { params: Promise<{ id: string }> };
const Body = z.object({ body: z.string().trim().min(1).max(500) });

// POST /api/debates/:id/args  { body }  -> argues for the side you voted
export const POST = route(async (req: Request, { params }: Ctx) => {
  const user = await requireUser();
  const { id } = await params;
  const vote = await db.debateVote.findUnique({ where: { debateId_userId: { debateId: id, userId: user.id } } });
  if (!vote) throw new HttpError(400, "Vote first, then make your case");
  const { body } = Body.parse(await req.json());
  const a = await db.debateArg.create({ data: { debateId: id, userId: user.id, side: vote.side, body } });
  return { id: a.id };
});
