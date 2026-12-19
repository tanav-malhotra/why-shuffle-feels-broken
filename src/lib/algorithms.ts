import { Track } from "./artists";

export type Rng = () => number;

export function createRng(seed: number): Rng {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function fisherYates(tracks: Track[], rng: Rng = Math.random): Track[] {
  const arr = [...tracks];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export interface SwapStep {
  i: number;
  j: number;
  snapshot: Track[];
}

export function generateFisherYatesSteps(tracks: Track[], rng: Rng = Math.random): SwapStep[] {
  const arr = [...tracks];
  const steps: SwapStep[] = [];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
    steps.push({ i, j, snapshot: [...arr] });
  }
  return steps;
}

export function naiveNoRepeatShuffle(tracks: Track[], rng: Rng = Math.random): Track[] {
  const pool = fisherYates(tracks, rng);
  const result: Track[] = [];
  while (pool.length > 0) {
    const prevArtist = result.length > 0 ? result[result.length - 1].artistId : null;
    const validIndex = pool.findIndex((t) => t.artistId !== prevArtist);
    if (validIndex !== -1) {
      result.push(pool.splice(validIndex, 1)[0]);
    } else {
      result.push(pool.shift()!);
    }
  }
  return result;
}

export function roundRobinShuffle(tracks: Track[], rng: Rng = Math.random): Track[] {
  const groups = new Map<string, Track[]>();
  for (const track of tracks) {
    const list = groups.get(track.artistId) ?? [];
    list.push(track);
    groups.set(track.artistId, list);
  }
  const artistIds = Array.from(groups.keys());
  const shuffledGroups = new Map<string, Track[]>();
  for (const id of artistIds) {
    shuffledGroups.set(id, fisherYates(groups.get(id)!, rng));
  }
  const result: Track[] = [];
  let added = true;
  while (added) {
    added = false;
    for (const id of artistIds) {
      const list = shuffledGroups.get(id)!;
      if (list.length > 0) {
        result.push(list.shift()!);
        added = true;
      }
    }
  }
  return result;
}

export interface PlacedTrack {
  track: Track;
  artistId: string;
  basePos: number;
  pos: number;
  laneIndex: number;
}

export interface DitherOptions {
  jitter: number;
  useOffset: boolean;
  seed: number;
}

export function computeDitherLayout(tracks: Track[], options: DitherOptions): {
  placed: PlacedTrack[];
  queue: Track[];
} {
  const rng = createRng(options.seed);
  const groups = new Map<string, Track[]>();
  const artistOrder: string[] = [];

  for (const track of tracks) {
    if (!groups.has(track.artistId)) {
      groups.set(track.artistId, []);
      artistOrder.push(track.artistId);
    }
    groups.get(track.artistId)!.push(track);
  }

  const placed: PlacedTrack[] = [];

  artistOrder.forEach((artistId, laneIndex) => {
    const list = fisherYates(groups.get(artistId)!, rng);
    const k = list.length;
    const step = 1 / k;
    const offset = options.useOffset ? rng() * step : (laneIndex / Math.max(artistOrder.length, 1)) * step * 0.85;

    list.forEach((track, idx) => {
      const noise = rng() - 0.5;
      const basePos = offset + idx * step;
      const rawPos = basePos + noise * step * options.jitter * 1.85;
      const pos = Math.min(0.996, Math.max(0.004, rawPos));
      placed.push({
        track,
        artistId,
        basePos: Math.min(0.996, Math.max(0.004, basePos)),
        pos,
        laneIndex,
      });
    });
  });

  const sorted = [...placed].sort((a, b) => a.pos - b.pos);
  return {
    placed,
    queue: sorted.map((p) => p.track),
  };
}

export function ditheredSpreadShuffle(tracks: Track[], jitter = 0.35, rngSeed?: number): Track[] {
  const seed = rngSeed ?? Math.floor(Math.random() * 1_000_000_000);
  return computeDitherLayout(tracks, { jitter, useOffset: true, seed }).queue;
}

export function getCollisionIndices(queue: Track[]): Set<number> {
  const set = new Set<number>();
  for (let i = 0; i < queue.length - 1; i++) {
    if (queue[i].artistId === queue[i + 1].artistId) {
      set.add(i);
      set.add(i + 1);
    }
  }
  return set;
}

export function countAdjacentRepeats(queue: Track[]): number {
  let count = 0;
  for (let i = 0; i < queue.length - 1; i++) {
    if (queue[i].artistId === queue[i + 1].artistId) {
      count++;
    }
  }
  return count;
}

export function maxArtistRun(queue: Track[]): number {
  if (queue.length === 0) return 0;
  let best = 1;
  let curr = 1;
  for (let i = 1; i < queue.length; i++) {
    if (queue[i].artistId === queue[i - 1].artistId) {
      curr++;
      if (curr > best) best = curr;
    } else {
      curr = 1;
    }
  }
  return best;
}

export function computePredictability(queue: Track[]): number {
  if (queue.length < 4) return 0;
  const uniqueArtists = new Set(queue.map((t) => t.artistId)).size;
  if (uniqueArtists <= 1) return 100;

  let maxMatchRate = 0;
  const maxLag = Math.min(uniqueArtists + 1, Math.floor(queue.length / 2));
  for (let lag = 2; lag <= maxLag; lag++) {
    let matches = 0;
    const total = queue.length - lag;
    for (let i = 0; i < total; i++) {
      if (queue[i].artistId === queue[i + lag].artistId) {
        matches++;
      }
    }
    const rate = matches / total;
    if (rate > maxMatchRate) maxMatchRate = rate;
  }

  const baseline = 1 / uniqueArtists;
  const normalized = (maxMatchRate - baseline) / Math.max(0.01, 1 - baseline);
  return Math.round(Math.max(0, Math.min(1, normalized)) * 100);
}

export function computeFeelsRandomScore(queue: Track[]): number {
  if (queue.length < 2) return 100;
  const repeats = countAdjacentRepeats(queue);
  const predictability = computePredictability(queue);
  const repeatPenalty = Math.min(65, repeats * 24);
  const patternPenalty = predictability > 45 ? (predictability - 45) * 0.85 : 0;
  return Math.round(Math.max(5, Math.min(100, 100 - repeatPenalty - patternPenalty)));
}

export interface MonteCarloSummary {
  trials: number;
  withRepeatPct: number;
  avgRepeats: number;
  maxRunThreePlusPct: number;
  histogram: number[];
}

export function runFisherYatesTrials(tracks: Track[], trials = 1000): MonteCarloSummary {
  let withRepeat = 0;
  let totalRepeats = 0;
  let runThreePlus = 0;
  const histogram = [0, 0, 0, 0, 0, 0, 0];

  for (let t = 0; t < trials; t++) {
    const q = fisherYates(tracks);
    const repeats = countAdjacentRepeats(q);
    if (repeats > 0) withRepeat++;
    totalRepeats += repeats;
    if (maxArtistRun(q) >= 3) runThreePlus++;
    const bucket = Math.min(histogram.length - 1, repeats);
    histogram[bucket]++;
  }

  return {
    trials,
    withRepeatPct: Math.round((withRepeat / trials) * 1000) / 10,
    avgRepeats: Math.round((totalRepeats / trials) * 100) / 100,
    maxRunThreePlusPct: Math.round((runThreePlus / trials) * 1000) / 10,
    histogram,
  };
}

export type CoinSide = "H" | "T";

export interface CoinAnalysis {
  count: number;
  headsCount: number;
  switchRate: number;
  longestRun: number;
  verdictTitle: string;
  verdictBody: string;
  caughtHuman: boolean;
}

export function analyzeCoinFlips(flips: CoinSide[]): CoinAnalysis {
  const count = flips.length;
  const headsCount = flips.filter((f) => f === "H").length;
  let switches = 0;
  let longestRun = count > 0 ? 1 : 0;
  let currentRun = 1;

  for (let i = 1; i < count; i++) {
    if (flips[i] !== flips[i - 1]) {
      switches++;
      currentRun = 1;
    } else {
      currentRun++;
      if (currentRun > longestRun) longestRun = currentRun;
    }
  }

  const switchRate = count > 1 ? Math.round((switches / (count - 1)) * 100) : 0;
  const caughtHuman = switchRate >= 60 || longestRun <= 2;

  let verdictTitle = "Surprisingly convincing";
  let verdictBody =
    "You let streaks happen instead of forcing every flip to switch. Most people flinch after two in a row.";

  if (switchRate >= 65 && longestRun <= 3) {
    verdictTitle = "Classic human fingerprint";
    verdictBody = `You switched sides ${switchRate}% of the time and stopped streaks at ${longestRun}. A fair coin only switches ~50% of the time and hits a run of 4+ in three out of four trials.`;
  } else if (switchRate >= 60) {
    verdictTitle = "Too much alternating";
    verdictBody = `You switched on ${switchRate}% of flips. Our brains treat alternating (H-T-H-T) as "more random" than clumping, even though a real coin has no memory.`;
  } else if (longestRun <= 2) {
    verdictTitle = "Streak shy";
    verdictBody = `Your longest streak was only ${longestRun}. Across 20 fair flips, never seeing 3 in a row happens less than 2% of the time.`;
  } else if (switchRate <= 34) {
    verdictTitle = "Over-corrected into clumps";
    verdictBody = `You only switched ${switchRate}% of the time—way clumpier than an actual coin! You might have anticipated the trick.`;
  }

  return {
    count,
    headsCount,
    switchRate,
    longestRun,
    verdictTitle,
    verdictBody,
    caughtHuman,
  };
}

export function generateRealCoinFlips(length = 20): CoinSide[] {
  return Array.from({ length }, () => (Math.random() < 0.5 ? "H" : "T"));
}
