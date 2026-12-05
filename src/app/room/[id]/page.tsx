import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { roomSecond } from "@/lib/rooms";
import { WatchRoom } from "@/components/WatchRoom";

export const dynamic = "force-dynamic";

export default async function RoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await getCurrentUser();
  const room = await db.watchRoom.findUnique({ where: { id }, include: { title: true, host: { select: { id: true, name: true } } } });
  if (!room) notFound();
  const runtime = room.title.runtimeMin ?? 120;

  return (
    <>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <div>
          {!room.endedAt && <div className="live">Live watch room · hosted by {room.host.id === me?.id ? "you" : room.host.name}</div>}
          <h1>{room.title.name}</h1>
        </div>
        <Link className="btn ghost" href={`/title/${room.title.slug}`}>Leave room</Link>
      </div>
      <WatchRoom
        roomId={room.id}
        runtimeMin={runtime}
        isHost={room.hostId === me?.id}
        initial={{ second: roomSecond(room, runtime), playing: room.playing && !room.endedAt, ended: Boolean(room.endedAt) }}
      />
    </>
  );
}
