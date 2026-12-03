import { and, count, desc, eq, gt } from 'drizzle-orm';
import {
  computeLeaderboardScore,
  type LeaderboardEntry,
  sanitizeIndianState,
  STARTER_INDIA_PLAYERS,
} from '../game/indiaStates.ts';
import { db } from './index.ts';
import { players, type PlayerRow } from './schema.ts';

let seededChecked = false;

export async function ensureStarterLeaderboardSeeded(): Promise<void> {
  if (seededChecked) return;
  try {
    const existing = await db.select({ total: count() }).from(players);
    const totalCount = Number(existing[0]?.total ?? 0);
    if (totalCount === 0) {
      await db
        .insert(players)
        .values(
          STARTER_INDIA_PLAYERS.map((p) => ({
            uid: p.uid,
            email: null,
            displayName: p.displayName,
            country: 'India',
            state: p.state,
            skin: p.skin,
            catFace: p.catFace,
            highestLevel: p.highestLevel,
            totalSolved: p.totalSolved,
            totalStars: p.totalStars,
            dailyStreak: p.dailyStreak,
            score: p.score,
            clearedLv50: p.clearedLv50,
            clearedLv100: p.clearedLv100,
            savePayload: null,
            isSeeded: true,
          })),
        )
        .onConflictDoNothing();
    }
    seededChecked = true;
  } catch (error) {
    console.error('Failed to ensure starter leaderboard seed:', error);
    throw new Error('Could not initialize leaderboard records.', { cause: error });
  }
}

function toPublicEntry(row: PlayerRow): LeaderboardEntry {
  return {
    uid: row.uid,
    displayName: row.displayName,
    country: row.country,
    state: row.state,
    skin: row.skin,
    catFace: row.catFace,
    highestLevel: row.highestLevel,
    totalSolved: row.totalSolved,
    totalStars: row.totalStars,
    dailyStreak: row.dailyStreak,
    score: row.score,
    clearedLv50: row.clearedLv50,
    clearedLv100: row.clearedLv100,
    isSeeded: row.isSeeded,
  };
}

export async function getLeaderboardEntries(
  stateFilter?: string,
  limit = 50,
): Promise<LeaderboardEntry[]> {
  try {
    await ensureStarterLeaderboardSeeded();
    const safeLimit = Math.min(Math.max(limit, 5), 100);
    const isFiltered = stateFilter && stateFilter !== 'ALL';

    const rows = isFiltered
      ? await db
          .select()
          .from(players)
          .where(eq(players.state, sanitizeIndianState(stateFilter)))
          .orderBy(desc(players.score), desc(players.totalSolved), desc(players.highestLevel))
          .limit(safeLimit)
      : await db
          .select()
          .from(players)
          .orderBy(desc(players.score), desc(players.totalSolved), desc(players.highestLevel))
          .limit(safeLimit);

    return rows.map(toPublicEntry);
  } catch (error) {
    console.error('Failed to query leaderboard entries:', error);
    throw new Error('Unable to load leaderboard right now.', { cause: error });
  }
}

export async function getPlayerByUid(uid: string): Promise<PlayerRow | null> {
  try {
    const rows = await db.select().from(players).where(eq(players.uid, uid)).limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Failed to fetch player profile:', error);
    throw new Error('Unable to load player profile.', { cause: error });
  }
}

export interface SyncPlayerPayload {
  uid: string;
  email: string | null;
  displayName: string;
  state: string;
  skin: string;
  catFace: string;
  highestLevel: number;
  totalSolved: number;
  totalStars: number;
  dailyStreak: number;
  clearedLv50: boolean;
  clearedLv100: boolean;
  savePayload: string | null;
}

export async function upsertPlayerProgress(input: SyncPlayerPayload): Promise<{
  player: LeaderboardEntry;
  indiaRank: number;
  stateRank: number;
}> {
  try {
    await ensureStarterLeaderboardSeeded();
    const cleanName = input.displayName.trim().slice(0, 28) || 'Cat Player';
    const cleanState = sanitizeIndianState(input.state);
    const highestLevel = Math.min(100, Math.max(1, Math.floor(input.highestLevel)));
    const totalSolved = Math.max(0, Math.floor(input.totalSolved));
    const totalStars = Math.max(0, Math.floor(input.totalStars));
    const dailyStreak = Math.max(0, Math.floor(input.dailyStreak));
    const score = computeLeaderboardScore({
      totalSolved,
      totalStars,
      highestLevel,
      dailyStreak,
      clearedLv50: Boolean(input.clearedLv50),
      clearedLv100: Boolean(input.clearedLv100),
    });

    const result = await db
      .insert(players)
      .values({
        uid: input.uid,
        email: input.email,
        displayName: cleanName,
        country: 'India',
        state: cleanState,
        skin: input.skin.slice(0, 24),
        catFace: input.catFace.slice(0, 32),
        highestLevel,
        totalSolved,
        totalStars,
        dailyStreak,
        score,
        clearedLv50: Boolean(input.clearedLv50),
        clearedLv100: Boolean(input.clearedLv100),
        savePayload: input.savePayload,
        isSeeded: false,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: players.uid,
        set: {
          email: input.email,
          displayName: cleanName,
          state: cleanState,
          skin: input.skin.slice(0, 24),
          catFace: input.catFace.slice(0, 32),
          highestLevel,
          totalSolved,
          totalStars,
          dailyStreak,
          score,
          clearedLv50: Boolean(input.clearedLv50),
          clearedLv100: Boolean(input.clearedLv100),
          savePayload: input.savePayload,
          isSeeded: false,
          updatedAt: new Date(),
        },
      })
      .returning();

    const savedRow = result[0];

    const [aboveIndia, aboveState] = await Promise.all([
      db.select({ c: count() }).from(players).where(gt(players.score, savedRow.score)),
      db
        .select({ c: count() })
        .from(players)
        .where(and(eq(players.state, savedRow.state), gt(players.score, savedRow.score))),
    ]);

    return {
      player: toPublicEntry(savedRow),
      indiaRank: Number(aboveIndia[0]?.c ?? 0) + 1,
      stateRank: Number(aboveState[0]?.c ?? 0) + 1,
    };
  } catch (error) {
    console.error('Failed to sync player progress:', error);
    throw new Error('Could not save your leaderboard progress.', { cause: error });
  }
}
