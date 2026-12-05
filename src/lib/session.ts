import { cookies } from "next/headers";
import { db } from "./db";
import { HttpError } from "./api";

/**
 * DEV-ONLY identity.
 *
 * Everyone is treated as the user whose handle is in the `rr_handle` cookie,
 * falling back to DEV_USER_HANDLE (default "you", created by the seed).
 * Replace this file with real auth (Auth.js, Clerk or Supabase Auth) before
 * anyone else uses the app. Every page and API route gets the user from here,
 * so this is the only place that has to change.
 */
export async function getCurrentUser() {
  const jar = await cookies();
  const handle = jar.get("rr_handle")?.value ?? process.env.DEV_USER_HANDLE ?? "you";
  return db.user.findUnique({ where: { handle } });
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) throw new HttpError(401, "Sign in to do that");
  return user;
}

/** Ids of the people the user follows, plus the user. Used to build feeds. */
export async function circleIds(userId: string) {
  const follows = await db.follow.findMany({ where: { followerId: userId }, select: { followingId: true } });
  return [userId, ...follows.map((f) => f.followingId)];
}
