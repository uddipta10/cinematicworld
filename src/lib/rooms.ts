import type { WatchRoom } from "@prisma/client";

/** Where the room's shared clock is right now, in seconds into the title. */
export function roomSecond(room: Pick<WatchRoom, "positionSec" | "playing" | "clockAt" | "endedAt">, runtimeMin: number, now = Date.now()) {
  const running = room.playing && !room.endedAt;
  const sec = room.positionSec + (running ? (now - room.clockAt.getTime()) / 1000 : 0);
  return Math.max(0, Math.min(runtimeMin * 60, Math.floor(sec)));
}
