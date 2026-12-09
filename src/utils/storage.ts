export interface RankingEntry {
  nickname: string;
  score: number;
  updatedAt: number;
}

export interface StoredGameData {
  bestScore: number;
  rankings: RankingEntry[];
}

export interface GameResultOutcome {
  data: StoredGameData;
  isNewBest: boolean;
  previousBest: number;
  rankPosition: number | null;
  improvedPersonalRank: boolean;
}

const STORAGE_KEY = 'garden_whack_a_mole_v1';
const NICKNAME_KEY = 'garden_whack_a_mole_nickname';
const MUTED_KEY = 'garden_whack_a_mole_muted';

const DEFAULT_DATA: StoredGameData = {
  bestScore: 0,
  rankings: [],
};

function sanitizeRankings(raw: unknown): RankingEntry[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  const byNickname = new Map<string, RankingEntry>();

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const candidate = item as Partial<RankingEntry>;
    const nickname = typeof candidate.nickname === 'string' ? candidate.nickname.trim() : '';
    const score =
      typeof candidate.score === 'number' && Number.isFinite(candidate.score) && candidate.score >= 0
        ? Math.floor(candidate.score)
        : null;
    const updatedAt =
      typeof candidate.updatedAt === 'number' && Number.isFinite(candidate.updatedAt)
        ? candidate.updatedAt
        : 0;

    if (!nickname || score === null) continue;

    const existing = byNickname.get(nickname);
    if (!existing || score > existing.score) {
      byNickname.set(nickname, { nickname, score, updatedAt });
    }
  }

  return Array.from(byNickname.values())
    .sort((a, b) => b.score - a.score || a.updatedAt - b.updatedAt)
    .slice(0, 3);
}

export function loadGameData(): StoredGameData {
  if (typeof window === 'undefined') {
    return DEFAULT_DATA;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return DEFAULT_DATA;
    }

    const parsed = JSON.parse(raw) as Partial<StoredGameData>;
    const bestScore =
      typeof parsed.bestScore === 'number' &&
      Number.isFinite(parsed.bestScore) &&
      parsed.bestScore >= 0
        ? Math.floor(parsed.bestScore)
        : 0;
    const rankings = sanitizeRankings(parsed.rankings);

    // Ensure bestScore is never lower than the top ranked score if storage was manually edited
    const topRankedScore = rankings[0]?.score ?? 0;

    return {
      bestScore: Math.max(bestScore, topRankedScore),
      rankings,
    };
  } catch {
    return DEFAULT_DATA;
  }
}

export function saveGameData(data: StoredGameData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore quota or private mode storage errors
  }
}

/**
 * Applies the strict game scoring and ranking rules:
 * 1. Only update bestScore when score > current.bestScore.
 * 2. Keep only 1 highest score per nickname.
 * 3. Sort descending by score.
 * 4. Keep only Top 3 (remove 4th place and below).
 */
export function recordGameResult(
  current: StoredGameData,
  rawNickname: string,
  score: number,
): GameResultOutcome {
  const nickname = rawNickname.trim();
  const safeScore = Math.max(0, Math.floor(score));
  const now = Date.now();

  const previousBest = current.bestScore;
  const isNewBest = safeScore > previousBest;
  const nextBestScore = isNewBest ? safeScore : previousBest;

  const existingIndex = current.rankings.findIndex((entry) => entry.nickname === nickname);
  const nextRankings = current.rankings.map((entry) => ({ ...entry }));
  let improvedPersonalRank = false;

  if (existingIndex >= 0) {
    if (safeScore > nextRankings[existingIndex].score) {
      nextRankings[existingIndex] = {
        nickname,
        score: safeScore,
        updatedAt: now,
      };
      improvedPersonalRank = true;
    }
  } else {
    nextRankings.push({
      nickname,
      score: safeScore,
      updatedAt: now,
    });
    improvedPersonalRank = true;
  }

  // Sort by highest score first, keep only top 3
  const sortedTopThree = nextRankings
    .sort((a, b) => b.score - a.score || a.updatedAt - b.updatedAt)
    .slice(0, 3);

  const rankIndex = sortedTopThree.findIndex((entry) => entry.nickname === nickname);
  const rankPosition = rankIndex >= 0 ? rankIndex + 1 : null;

  const updatedData: StoredGameData = {
    bestScore: nextBestScore,
    rankings: sortedTopThree,
  };

  saveGameData(updatedData);

  return {
    data: updatedData,
    isNewBest,
    previousBest,
    rankPosition,
    improvedPersonalRank: rankPosition !== null && improvedPersonalRank,
  };
}

export function clearStoredGameData(): StoredGameData {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
  }
  return DEFAULT_DATA;
}

export function loadSavedNickname(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(NICKNAME_KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveNickname(nickname: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(NICKNAME_KEY, nickname.trim());
  } catch {
    // Ignore storage error
  }
}

export function loadMutedPreference(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(MUTED_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveMutedPreference(muted: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MUTED_KEY, String(muted));
  } catch {
    // Ignore storage error
  }
}
