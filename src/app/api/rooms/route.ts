import { z } from "zod";
import { route, HttpError } from "@/lib/api";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";

const Body = z.object({ titleId: z.string() });

// POST /api/rooms  { titleId }  -> { id } of a new watch room you host
export const POST = route(async (req: Request) => {
  const user = await requireUser();
  const { titleId } = Body.parse(await req.json());
  const title = await db.title.findUnique({ where: { id: titleId } });
  if (!title) throw new HttpError(404, "That title doesn't exist");
  const room = await db.watchRoom.create({ data: { titleId, hostId: user.id, playing: false } });
  return { id: room.id };
});
