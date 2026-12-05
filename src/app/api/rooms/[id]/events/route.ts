import { z } from "zod";
import { route, HttpError } from "@/lib/api";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { roomSecond } from "@/lib/rooms";
import { REACTION_KEYS } from "@/lib/format";

type Ctx = { params: Promise<{ id: string }> };

const Body = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("REACTION"), reaction: z.enum(REACTION_KEYS) }),
  z.object({ kind: z.literal("CHAT"), text: z.string().trim().min(1).max(300) }),
]);

// POST /api/rooms/:id/events  { kind: "REACTION", reaction } | { kind: "CHAT", text }
// The timestamp comes from the server's clock, so nobody can fake when they reacted.
export const POST = route(async (req: Request, { params }: Ctx) => {
  const user = await requireUser();
  const { id } = await params;
  const room = await db.watchRoom.findUnique({ where: { id }, include: { title: { select: { runtimeMin: true } } } });
  if (!room) throw new HttpError(404, "Room not found");
  if (room.endedAt) throw new HttpError(409, "This room has ended");
  const b = Body.parse(await req.json());
  const e = await db.roomEvent.create({
    data: {
      roomId: id, titleId: room.titleId, userId: user.id, kind: b.kind,
      reaction: b.kind === "REACTION" ? b.reaction : null,
      text: b.kind === "CHAT" ? b.text : null,
      atSecond: roomSecond(room, room.title.runtimeMin ?? 120),
    },
  });
  return { id: e.id };
});
