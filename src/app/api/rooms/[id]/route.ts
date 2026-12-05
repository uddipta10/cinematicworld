import type { NextRequest } from "next/server";
import { z } from "zod";
import { route, HttpError } from "@/lib/api";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { roomSecond } from "@/lib/rooms";

type Ctx = { params: Promise<{ id: string }> };

/**
 * GET /api/rooms/:id?after=<ISO date>
 * The room's clock plus every event since `after`. The client polls this every
 * two seconds. To go real-time, push the same payload over a WebSocket
 * (Pusher, Ably, Supabase Realtime or Socket.IO) and keep this as the fallback.
 */
export const GET = route(async (req: NextRequest, { params }: Ctx) => {
  const { id } = await params;
  const after = req.nextUrl.searchParams.get("after");
  const room = await db.watchRoom.findUnique({ where: { id }, include: { title: { select: { runtimeMin: true } } } });
  if (!room) throw new HttpError(404, "Room not found");
  const events = await db.roomEvent.findMany({
    where: { roomId: id, ...(after ? { createdAt: { gt: new Date(after) } } : {}) },
    orderBy: { createdAt: "asc" },
    take: 200,
    include: { user: { select: { name: true, handle: true } } },
  });
  return {
    clock: { second: roomSecond(room, room.title.runtimeMin ?? 120), playing: room.playing && !room.endedAt, ended: Boolean(room.endedAt) },
    events: events.map((e) => ({
      id: e.id, kind: e.kind, reaction: e.reaction, text: e.text, atSecond: e.atSecond,
      createdAt: e.createdAt.toISOString(), who: e.user.name, handle: e.user.handle,
    })),
  };
});

const Patch = z.object({
  playing: z.boolean().optional(),
  positionSec: z.number().int().min(0).optional(),
  end: z.boolean().optional(),
});

// PATCH /api/rooms/:id  { playing?, positionSec?, end? }  (host only)
export const PATCH = route(async (req: Request, { params }: Ctx) => {
  const user = await requireUser();
  const { id } = await params;
  const room = await db.watchRoom.findUnique({ where: { id }, include: { title: { select: { runtimeMin: true } } } });
  if (!room) throw new HttpError(404, "Room not found");
  if (room.hostId !== user.id) throw new HttpError(403, "Only the host controls playback");
  const b = Patch.parse(await req.json());
  const now = new Date();
  const position = b.positionSec ?? roomSecond(room, room.title.runtimeMin ?? 120, now.getTime());
  await db.watchRoom.update({
    where: { id },
    data: { positionSec: position, playing: b.playing ?? room.playing, clockAt: now, endedAt: b.end ? now : room.endedAt },
  });
  return { ok: true };
});
