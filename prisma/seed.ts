/**
 * Sample data so the app is alive on first run: six users, ten titles,
 * logs, reviews, debates, clubs, a week of puzzles and enough watch-room
 * reactions to draw every title's reaction timeline.
 *
 * Run with `npm run db:seed`. It wipes the database first.
 */
import { db } from "../src/lib/db";

const TITLES = [
  { slug: "parasite", name: "Parasite", year: 2019, kind: "FILM", creator: "Bong Joon-ho", language: "Korean", runtimeMin: 132, genres: "Thriller, dark comedy", hue: [150, 30] },
  { slug: "manjummel-boys", name: "Manjummel Boys", year: 2024, kind: "FILM", creator: "Chidambaram", language: "Malayalam", runtimeMin: 135, genres: "Survival drama", hue: [25, 160] },
  { slug: "past-lives", name: "Past Lives", year: 2023, kind: "FILM", creator: "Celine Song", language: "English, Korean", runtimeMin: 106, genres: "Romance, drama", hue: [210, 330] },
  { slug: "dune-part-two", name: "Dune: Part Two", year: 2024, kind: "FILM", creator: "Denis Villeneuve", language: "English", runtimeMin: 166, genres: "Science fiction", hue: [32, 12] },
  { slug: "village-rockstars", name: "Village Rockstars", year: 2017, kind: "FILM", creator: "Rima Das", language: "Assamese", runtimeMin: 87, genres: "Coming of age", hue: [95, 190] },
  { slug: "aftersun", name: "Aftersun", year: 2022, kind: "FILM", creator: "Charlotte Wells", language: "English", runtimeMin: 102, genres: "Drama", hue: [190, 20] },
  { slug: "anatomy-of-a-fall", name: "Anatomy of a Fall", year: 2023, kind: "FILM", creator: "Justine Triet", language: "French, English", runtimeMin: 151, genres: "Courtroom drama", hue: [220, 250] },
  { slug: "rrr", name: "RRR", year: 2022, kind: "FILM", creator: "S. S. Rajamouli", language: "Telugu", runtimeMin: 187, genres: "Action epic", hue: [5, 40] },
  { slug: "severance", name: "Severance", year: 2022, kind: "SERIES", creator: "Apple TV+", language: "English", runtimeMin: 50, genres: "Sci-fi thriller", hue: [180, 210], seasons: [9, 10] },
  { slug: "panchayat", name: "Panchayat", year: 2020, kind: "SERIES", creator: "Prime Video", language: "Hindi", runtimeMin: 35, genres: "Comedy drama", hue: [80, 45], seasons: [8, 8, 8, 8] },
] as const;

const USERS = [
  { handle: "you", name: "You", bio: "Logging everything I watch.", topFour: "parasite,aftersun,past-lives,manjummel-boys" },
  { handle: "ananya", name: "Ananya" },
  { handle: "rohan", name: "Rohan" },
  { handle: "meera", name: "Meera" },
  { handle: "kabir", name: "Kabir" },
  { handle: "zoya", name: "Zoya" },
];

// handle -> [slug, rating, review?, cinema?]
const LOGS: Record<string, [string, number, string?, string?][]> = {
  you: [
    ["parasite", 5, "Still the best ending of the decade."],
    ["dune-part-two", 4, undefined, "PVR Phoenix, Mumbai"],
    ["past-lives", 4.5],
  ],
  ananya: [["parasite", 5, "Funniest film I have ever been scared by."], ["past-lives", 4.5], ["aftersun", 5], ["anatomy-of-a-fall", 4], ["dune-part-two", 3.5, "Gorgeous, but I missed the quiet of Part One."]],
  rohan: [["rrr", 5], ["dune-part-two", 5, "Saw it in IMAX twice. The sound alone is worth the ticket.", "IMAX Wadala"], ["parasite", 4], ["manjummel-boys", 4.5]],
  meera: [["manjummel-boys", 5, "Watched it in a packed hall in Kochi. People were clapping at the end.", "Kavitha, Kochi"], ["village-rockstars", 4.5], ["past-lives", 4], ["aftersun", 4, "That last ten minutes. I sat through the credits in silence."]],
  kabir: [["dune-part-two", 4.5], ["anatomy-of-a-fall", 4.5], ["parasite", 5, "Every staircase in this film is doing work. Rewatch and watch only the stairs."], ["rrr", 3]],
  zoya: [["aftersun", 4.5, "It sneaks up on you hours later."], ["past-lives", 5, "A film about the people we could have been."], ["village-rockstars", 4], ["anatomy-of-a-fall", 5]],
};

const CLUBS = [
  { slug: "campus-film-society", name: "Campus Film Society", about: "IIT Bombay students. One film a week, discussion on Sunday nights.", pick: "aftersun", days: 3, members: ["you", "zoya", "kabir", "ananya"], posts: [["zoya", "The swimming pool scene felt like a memory I did not know I had."], ["kabir", "Anyone else catch the polaroid developing across the whole runtime?"]], past: ["parasite", "past-lives", "anatomy-of-a-fall", "rrr"] },
  { slug: "malayalam-mondays", name: "Malayalam Mondays", about: "New and classic Malayalam cinema, one pick every Monday.", pick: "manjummel-boys", days: 1, members: ["meera", "rohan"], posts: [["meera", "Subtitled screening at my place on Sunday if anyone in Mumbai wants in."]], past: [] },
  { slug: "northeast-on-screen", name: "Northeast on Screen", about: "Films from Assam and the Northeast, with directors joining live when they can.", pick: "village-rockstars", days: 6, members: ["meera", "zoya"], posts: [["meera", "Rima Das made this almost entirely by herself. Watch it with that in mind."]], past: [] },
];

const PUZZLES: [string, string[]][] = [
  ["village-rockstars", ["Assamese, 2017", "A girl in a village dreams of owning a real guitar", "Its director also shot, edited and produced it"]],
  ["parasite", ["Korean, 2019", "Two families, one house, a lot of stairs", "First non-English-language Best Picture winner"]],
  ["manjummel-boys", ["Malayalam, 2024", "A group of friends on a trip to Kodaikanal", "Based on a real rescue at a cave"]],
  ["aftersun", ["British, 2022", "A holiday in Turkey remembered years later", "A father, a daughter and a camcorder"]],
];

const REACTIONS = ["gasp", "laugh", "cry", "wow", "ugh"];

// Small deterministic random generator so every seed looks the same.
function rng(seed: string) {
  let x = 0;
  for (const c of seed) x = (x * 31 + c.charCodeAt(0)) >>> 0;
  return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296);
}

const pad = (n: number) => String(n).padStart(2, "0");
const localDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const daysAgo = (n: number) => new Date(Date.now() - n * 864e5);

async function main() {
  // Wipe in dependency order.
  await db.$transaction([
    db.puzzleAttempt.deleteMany(), db.puzzleDay.deleteMany(), db.clubPost.deleteMany(), db.clubPick.deleteMany(),
    db.clubMember.deleteMany(), db.club.deleteMany(), db.debateArg.deleteMany(), db.debateVote.deleteMany(),
    db.debate.deleteMany(), db.episodePost.deleteMany(), db.roomEvent.deleteMany(), db.watchRoom.deleteMany(),
    db.like.deleteMany(), db.logEntry.deleteMany(), db.episode.deleteMany(), db.season.deleteMany(),
    db.title.deleteMany(), db.follow.deleteMany(), db.user.deleteMany(),
  ]);

  const users: Record<string, string> = {};
  for (const u of USERS) users[u.handle] = (await db.user.create({ data: u })).id;
  for (const h of Object.keys(users)) {
    if (h !== "you") {
      await db.follow.create({ data: { followerId: users.you, followingId: users[h] } });
      await db.follow.create({ data: { followerId: users[h], followingId: users.you } });
    }
  }

  const titles: Record<string, { id: string; runtimeMin: number }> = {};
  for (const t of TITLES) {
    const seasons = "seasons" in t ? t.seasons : [];
    const row = await db.title.create({
      data: {
        slug: t.slug, name: t.name, year: t.year, kind: t.kind, creator: t.creator, language: t.language,
        runtimeMin: t.runtimeMin, genres: t.genres, hueA: t.hue[0], hueB: t.hue[1],
        seasons: {
          create: seasons.map((count, i) => ({
            number: i + 1,
            episodes: { create: Array.from({ length: count }, (_, e) => ({ number: e + 1, runtimeMin: t.runtimeMin })) },
          })),
        },
      },
    });
    titles[t.slug] = { id: row.id, runtimeMin: t.runtimeMin };
  }

  // Film logs.
  let n = 0;
  for (const [handle, logs] of Object.entries(LOGS)) {
    for (const [slug, rating, review, cinema] of logs) {
      await db.logEntry.create({
        data: { userId: users[handle], titleId: titles[slug].id, rating, review, cinema, watchedOn: daysAgo(30 - n), createdAt: daysAgo(30 - n) },
      });
      n++;
    }
  }

  // Series logs: you are up to Severance S1E4; Kabir finished both seasons.
  const sev = await db.season.findMany({ where: { titleId: titles.severance.id }, include: { episodes: true }, orderBy: { number: "asc" } });
  for (const ep of sev[0].episodes.filter((e) => e.number <= 4)) {
    await db.logEntry.create({ data: { userId: users.you, titleId: titles.severance.id, episodeId: ep.id, rating: ep.number === 4 ? 4.5 : null, review: ep.number === 4 ? "The hallways!" : null, watchedOn: daysAgo(10 - ep.number) } });
  }
  for (const s of sev) for (const ep of s.episodes) {
    await db.logEntry.create({ data: { userId: users.kabir, titleId: titles.severance.id, episodeId: ep.id, watchedOn: daysAgo(3) } });
  }
  const lastEp = sev[1].episodes.find((e) => e.number === 10)!;
  await db.logEntry.create({ data: { userId: users.kabir, titleId: titles.severance.id, episodeId: lastEp.id, rating: 4.5, review: "Spoiler-free: the finale is worth the wait.", watchedOn: daysAgo(2) } });
  for (const ep of sev[0].episodes) {
    await db.episodePost.create({ data: { episodeId: ep.id, userId: users.ananya, body: ep.number <= 4 ? "I did not breathe for the last five minutes." : "Okay, this changes everything." } });
    await db.episodePost.create({ data: { episodeId: ep.id, userId: users.kabir, body: "The music cue at the end is doing so much." } });
  }

  // Past watch rooms with reactions so timelines have shape.
  for (const [slug, t] of Object.entries(titles)) {
    const r = rng(slug);
    const room = await db.watchRoom.create({ data: { titleId: t.id, hostId: users.rohan, playing: false, endedAt: daysAgo(5), positionSec: t.runtimeMin * 60 } });
    const peaks = [0.18, 0.47, 0.71, 0.9].map((p, i) => ({ at: p + (r() - 0.5) * 0.08, type: REACTIONS[(i + Math.floor(r() * 5)) % 5] }));
    const events = [];
    for (let i = 0; i < 260; i++) {
      const peak = r() < 0.6 ? peaks[Math.floor(r() * peaks.length)] : null;
      const at = peak ? peak.at + (r() - 0.5) * 0.08 : r();
      const reaction = peak && r() < 0.75 ? peak.type : REACTIONS[Math.floor(r() * 5)];
      const who = USERS[1 + Math.floor(r() * 5)].handle;
      events.push({ roomId: room.id, titleId: t.id, userId: users[who], kind: "REACTION", reaction, atSecond: Math.max(0, Math.min(t.runtimeMin * 60 - 1, Math.round(at * t.runtimeMin * 60))) });
    }
    await db.roomEvent.createMany({ data: events });
  }
  // One live room to join.
  await db.watchRoom.create({ data: { titleId: titles["dune-part-two"].id, hostId: users.rohan, positionSec: 1200, playing: true, clockAt: new Date() } });

  // Debates.
  const debates: [string, string, string, [string, string, string][], number, number][] = [
    ["dune-part-two", "rohan", "Part Two is better than Part One", [["rohan", "AGREE", "Bigger, braver, and the arena scene is pure cinema."], ["ananya", "DISAGREE", "Part One had mood. Part Two has noise."]], 3, 1],
    ["parasite", "kabir", "Parasite deserved Best Picture over 1917", [["kabir", "AGREE", "It is the rare film that works as genre and as an argument."]], 4, 0],
    ["rrr", "rohan", "RRR is the most rewatchable Indian film of the decade", [["rohan", "AGREE", "Naatu Naatu alone guarantees a rewatch a month."]], 2, 2],
  ];
  for (const [slug, author, claim, args, agree, disagree] of debates) {
    const d = await db.debate.create({ data: { titleId: titles[slug].id, authorId: users[author], claim } });
    for (const [h, side, body] of args) await db.debateArg.create({ data: { debateId: d.id, userId: users[h], side, body } });
    const voters = ["ananya", "rohan", "meera", "kabir", "zoya"];
    for (let i = 0; i < agree + disagree && i < voters.length; i++) {
      await db.debateVote.create({ data: { debateId: d.id, userId: users[voters[i]], side: i < agree ? "AGREE" : "DISAGREE" } });
    }
  }

  // Clubs.
  for (const c of CLUBS) {
    const club = await db.club.create({ data: { slug: c.slug, name: c.name, about: c.about } });
    for (const [i, h] of c.members.entries()) await db.clubMember.create({ data: { clubId: club.id, userId: users[h], role: i === 0 ? "OWNER" : "MEMBER" } });
    for (const [i, slug] of c.past.entries()) await db.clubPick.create({ data: { clubId: club.id, titleId: titles[slug].id, discussAt: daysAgo(7 * (c.past.length - i)) } });
    const pick = await db.clubPick.create({ data: { clubId: club.id, titleId: titles[c.pick].id, discussAt: new Date(Date.now() + c.days * 864e5) } });
    for (const [h, body] of c.posts) await db.clubPost.create({ data: { clubId: club.id, pickId: pick.id, userId: users[h], body } });
  }

  // Puzzles for the next two weeks.
  for (let d = -1; d < 14; d++) {
    const [slug, clues] = PUZZLES[(d + 4) % PUZZLES.length];
    await db.puzzleDay.create({ data: { date: localDate(new Date(Date.now() + d * 864e5)), titleId: titles[slug].id, clues: JSON.stringify(clues) } });
  }

  console.log("Seeded: 6 users, 10 titles, clubs, debates, rooms and puzzles. You are signed in as @you.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
