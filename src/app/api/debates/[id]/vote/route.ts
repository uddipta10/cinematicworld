import { z } from "zod";
import { route } from "@/lib/api";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";

type Ctx = { params: Promise<{ id: string }> };
const Body = z.object({ side: z.enum(["AGREE", "DISAGREE"]) });

// POST /api/debates/:id/vote  { side }  -> sets or changes your vote
export const POST = route(async (req: Request, { params }: Ctx) => {
  const user = await requireUser();
  const { id } = await params;
  const { side } = Body.parse(await req.json());
  await db.debateVote.upsert({
    where: { debateId_userId: { debateId: id, userId: user.id } },
    create: { debateId: id, userId: user.id, side },
    update: { side },
  });
  return { ok: true };
});
