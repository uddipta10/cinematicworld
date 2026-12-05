import { z } from "zod";
import { route, HttpError } from "@/lib/api";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { localDate } from "@/lib/format";

const MAX_GUESSES = 3;

async function state(userId: string) {
  const date = localDate();
  const day = await db.puzzleDay.findUnique({ where: { date }, include: { title: true } });
  if (!day) throw new HttpError(404, "No puzzle scheduled for today");
  const attempt = await db.puzzleAttempt.findUnique({ where: { userId_date: { userId, date } } });
  const guesses: string[] = attempt ? JSON.parse(attempt.guesses) : [];
  const clues: string[] = JSON.parse(day.clues);
  const solved = attempt?.solved ?? false;
  const done = solved || guesses.length >= MAX_GUESSES;
  const guessTitles = await db.title.findMany({ where: { slug: { in: guesses } }, select: { slug: true, name: true } });
  const names = new Map(guessTitles.map((t) => [t.slug, t.name]));
  return {
    day, date, guesses, solved, done,
    view: {
      date,
      clues: clues.slice(0, done ? clues.length : Math.min(clues.length, guesses.length + 1)),
      wrongGuesses: guesses.filter((g) => g !== day.title.slug).map((g) => names.get(g) ?? g),
      guessesLeft: Math.max(0, MAX_GUESSES - guesses.length),
      solved, done,
      // The answer is only revealed once the round is over.
      answer: done ? { slug: day.title.slug, name: day.title.name } : null,
    },
  };
}

// GET /api/puzzle  -> today's puzzle as you see it
export const GET = route(async () => {
  const user = await requireUser();
  return (await state(user.id)).view;
});

const Body = z.object({ guess: z.string().min(1) }); // a Title slug

// POST /api/puzzle  { guess }
export const POST = route(async (req: Request) => {
  const user = await requireUser();
  const s = await state(user.id);
  if (s.done) throw new HttpError(409, "Today's puzzle is over. Come back tomorrow.");
  const { guess } = Body.parse(await req.json());
  const exists = await db.title.findUnique({ where: { slug: guess } });
  if (!exists) throw new HttpError(400, "Pick a title from the suggestions");
  const guesses = [...s.guesses, guess];
  const solved = guess === s.day.title.slug;
  await db.puzzleAttempt.upsert({
    where: { userId_date: { userId: user.id, date: s.date } },
    create: { userId: user.id, date: s.date, guesses: JSON.stringify(guesses), solved },
    update: { guesses: JSON.stringify(guesses), solved },
  });
  return (await state(user.id)).view;
});
