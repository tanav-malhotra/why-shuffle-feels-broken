import { useMemo, useState } from "react";
import { ARTIST_MAP, ARTISTS, buildPlaylist, Track } from "../lib/artists";
import {
  computeFeelsRandomScore,
  computePredictability,
  countAdjacentRepeats,
  ditheredSpreadShuffle,
  fisherYates,
  getCollisionIndices,
  naiveNoRepeatShuffle,
  roundRobinShuffle,
} from "../lib/algorithms";
import { playClash, playClick, playTone } from "../lib/audio";
import { ArtistMark } from "./ArtistMark";

type AlgoKey = "fisher" | "naive" | "roundrobin" | "dither";
type SandboxTab = "builder" | "blindtest";

const ALGO_INFO: Record<AlgoKey, { name: string; note: string }> = {
  fisher: {
    name: "True Random (Fisher-Yates)",
    note: "Mathematically fair. Every song permutation is equally likely, so clumps appear constantly.",
  },
  naive: {
    name: "Naive \"No Repeat\" Rule",
    note: "Blocks back-to-back artists as it builds the queue. Works fine on even lists—until one big artist gets trapped at the very end.",
  },
  roundrobin: {
    name: "Strict Round-Robin",
    note: "Cycles artists in lockstep order. Eliminates adjacent repeats when possible, but listeners quickly spot the rigid pattern.",
  },
  dither: {
    name: "Spotify Dithered Spread",
    note: "Spaces each artist proportionally across the full timeline with random phase offset and gentle jitter.",
  },
};

function runAlgorithm(algo: AlgoKey, tracks: Track[]): Track[] {
  if (algo === "fisher") return fisherYates(tracks);
  if (algo === "naive") return naiveNoRepeatShuffle(tracks);
  if (algo === "roundrobin") return roundRobinShuffle(tracks);
  return ditheredSpreadShuffle(tracks, 0.35);
}

interface BlindRound {
  queueA: Track[];
  queueB: Track[];
  spotifyIsA: boolean;
  picked: "A" | "B" | null;
}

function makeBlindRound(): BlindRound {
  const base = buildPlaylist({ koda: 4, milo: 4, sora: 4, juno: 4 });
  let trueQ = fisherYates(base);
  for (let tries = 0; tries < 6 && countAdjacentRepeats(trueQ) === 0; tries++) {
    trueQ = fisherYates(base);
  }
  const fakeQ = ditheredSpreadShuffle(base, 0.34);
  const spotifyIsA = Math.random() < 0.5;
  return {
    queueA: spotifyIsA ? fakeQ : trueQ,
    queueB: spotifyIsA ? trueQ : fakeQ,
    spotifyIsA,
    picked: null,
  };
}

export function ShuffleSandbox() {
  const [tab, setTab] = useState<SandboxTab>("builder");
  const [counts, setCounts] = useState<Record<string, number>>({
    koda: 9,
    milo: 3,
    sora: 3,
    juno: 3,
  });
  const [algo, setAlgo] = useState<AlgoKey>("naive");
  const [rollVersion, setRollVersion] = useState(0);

  const [blindRound, setBlindRound] = useState<BlindRound>(makeBlindRound);
  const [score, setScore] = useState({ correct: 0, total: 0 });

  const playlist = useMemo(() => buildPlaylist(counts), [counts]);
  const totalSongs = playlist.length;

  const queue = useMemo(() => {
    void rollVersion;
    return runAlgorithm(algo, playlist);
  }, [algo, playlist, rollVersion]);

  const collisions = useMemo(() => getCollisionIndices(queue), [queue]);
  const repeatCount = useMemo(() => countAdjacentRepeats(queue), [queue]);
  const predictability = useMemo(() => computePredictability(queue), [queue]);
  const feelsRandom = useMemo(() => computeFeelsRandomScore(queue), [queue]);

  const benchmark = useMemo(() => {
    const keys: AlgoKey[] = ["fisher", "naive", "roundrobin", "dither"];
    const trials = 160;
    return keys.map((key) => {
      let repSum = 0;
      let feelSum = 0;
      let tailTrap = 0;
      for (let t = 0; t < trials; t++) {
        const q = runAlgorithm(key, playlist);
        repSum += countAdjacentRepeats(q);
        feelSum += computeFeelsRandomScore(q);
        if (q.length >= 3) {
          const last = q[q.length - 1].artistId;
          if (q[q.length - 2].artistId === last && q[q.length - 3].artistId === last) {
            tailTrap++;
          }
        }
      }
      return {
        key,
        name: ALGO_INFO[key].name,
        avgRepeats: (repSum / trials).toFixed(2),
        avgFeels: Math.round(feelSum / trials),
        tailPileupPct: Math.round((tailTrap / trials) * 100),
      };
    });
  }, [playlist]);

  function updateCount(artistId: string, delta: number) {
    playClick();
    setCounts((prev) => {
      const nextVal = Math.max(0, Math.min(10, (prev[artistId] ?? 0) + delta));
      const next = { ...prev, [artistId]: nextVal };
      const sum = Object.values(next).reduce((a, b) => a + b, 0);
      if (sum < 4) return prev;
      return next;
    });
  }

  function applyPreset(preset: Record<string, number>) {
    playClick();
    setCounts(preset);
    setRollVersion((v) => v + 1);
  }

  function handleBlindPick(choice: "A" | "B") {
    if (blindRound.picked !== null) return;
    const isCorrect = (choice === "A") === blindRound.spotifyIsA;
    if (isCorrect) {
      playTone(587.33, 0.1, "triangle", 0.08);
    } else {
      playClash();
    }
    setBlindRound((prev) => ({ ...prev, picked: choice }));
    setScore((prev) => ({
      correct: prev.correct + (isCorrect ? 1 : 0),
      total: prev.total + 1,
    }));
  }

  return (
    <div className="deck-panel">
      <div className="deck-header">
        <div className="segmented-mini" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "builder"}
            data-active={tab === "builder"}
            onClick={() => {
              playClick();
              setTab("builder");
            }}
          >
            Algorithm sandbox
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "blindtest"}
            data-active={tab === "blindtest"}
            onClick={() => {
              playClick();
              setTab("blindtest");
            }}
          >
            Blind taste test
          </button>
        </div>
        <span className="mono-chip">
          {tab === "builder" ? `${totalSongs} songs loaded` : `Score: ${score.correct} / ${score.total}`}
        </span>
      </div>

      {tab === "builder" ? (
        <div className="sandbox-body">
          <div className="preset-row">
            <span className="preset-label">Presets:</span>
            <button
              type="button"
              className="btn-secondary btn-compact"
              onClick={() => applyPreset({ koda: 9, milo: 3, sora: 3, juno: 3 })}
            >
              Favorite album (9-3-3-3)
            </button>
            <button
              type="button"
              className="btn-secondary btn-compact"
              onClick={() => applyPreset({ koda: 4, milo: 4, sora: 4, juno: 4 })}
            >
              Balanced (4-4-4-4)
            </button>
            <button
              type="button"
              className="btn-secondary btn-compact"
              onClick={() => applyPreset({ koda: 8, milo: 8, sora: 2, juno: 2 })}
            >
              Two heavyweights (8-8-2-2)
            </button>
          </div>

          <div className="artist-counter-grid">
            {ARTISTS.slice(0, 4).map((artist) => {
              const count = counts[artist.id] ?? 0;
              return (
                <div className="artist-counter-card" key={artist.id}>
                  <div className="artist-counter-head">
                    <span className="legend-swatch" style={{ backgroundColor: artist.color }} />
                    <span>{artist.name}</span>
                  </div>
                  <div className="stepper-row">
                    <button
                      type="button"
                      className="stepper-btn"
                      onClick={() => updateCount(artist.id, -1)}
                      aria-label={`Remove one ${artist.name} song`}
                    >
                      −
                    </button>
                    <span className="stepper-val">{count}</span>
                    <button
                      type="button"
                      className="stepper-btn"
                      onClick={() => updateCount(artist.id, 1)}
                      aria-label={`Add one ${artist.name} song`}
                    >
                      +
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="algo-selector-grid">
            {(Object.keys(ALGO_INFO) as AlgoKey[]).map((key) => (
              <button
                key={key}
                type="button"
                className="algo-option"
                data-active={algo === key}
                onClick={() => {
                  playClick();
                  setAlgo(key);
                }}
              >
                <span className="algo-option-name">{ALGO_INFO[key].name}</span>
              </button>
            ))}
          </div>

          <div className="sandbox-queue-well">
            <div className="sandbox-queue-head">
              <span>{ALGO_INFO[algo].note}</span>
              <button
                type="button"
                className="btn-primary btn-compact"
                onClick={() => {
                  playClick();
                  setRollVersion((v) => v + 1);
                }}
              >
                Shuffle again
              </button>
            </div>

            <div className="clump-queue">
              {queue.map((track, idx) => {
                const artist = ARTIST_MAP[track.artistId];
                const isCollision = collisions.has(idx);
                return (
                  <div
                    key={`${track.id}-${idx}`}
                    className="clump-chip"
                    data-collision={isCollision}
                    style={{ backgroundColor: artist.color, color: artist.ink }}
                    title={`${idx + 1}. ${artist.name} — ${track.title}`}
                  >
                    <ArtistMark shape={artist.shape} size={12} color={artist.ink} />
                    <span>{artist.short}</span>
                  </div>
                );
              })}
            </div>

            <div className="sandbox-metrics-inline">
              <span>
                Adjacent repeats: <strong data-danger={repeatCount > 0}>{repeatCount}</strong>
              </span>
              <span>
                Predictability: <strong>{predictability}%</strong>
              </span>
              <span>
                Feels random: <strong>{feelsRandom}/100</strong>
              </span>
            </div>
          </div>

          <div className="benchmark-table-wrap">
            <table className="benchmark-table">
              <thead>
                <tr>
                  <th>Algorithm (160-run avg on your playlist)</th>
                  <th>Avg repeats</th>
                  <th>Tail pile-up (3+ at end)</th>
                  <th>Feels random</th>
                </tr>
              </thead>
              <tbody>
                {benchmark.map((row) => (
                  <tr key={row.key} data-selected={row.key === algo}>
                    <td>{row.name}</td>
                    <td className="mono-cell">{row.avgRepeats}</td>
                    <td className="mono-cell">{row.tailPileupPct}%</td>
                    <td className="mono-cell">{row.avgFeels}/100</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="blind-body">
          <p className="blind-prompt">
            One of these two queues is <strong>True Fisher-Yates Random</strong>. The other is{" "}
            <strong>Spotify-Style Dithered Spread</strong>. Click the queue you think is faked:
          </p>

          <div className="blind-pair">
            {(["A", "B"] as const).map((label) => {
              const q = label === "A" ? blindRound.queueA : blindRound.queueB;
              const isSpotify = label === "A" ? blindRound.spotifyIsA : !blindRound.spotifyIsA;
              const revealed = blindRound.picked !== null;
              const cols = getCollisionIndices(q);
              const isChosen = blindRound.picked === label;

              return (
                <button
                  key={label}
                  type="button"
                  className="blind-card"
                  data-revealed={revealed}
                  data-chosen={isChosen}
                  data-correct={revealed && isSpotify}
                  onClick={() => handleBlindPick(label)}
                  disabled={revealed}
                >
                  <div className="blind-card-head">
                    <span className="blind-letter">Queue {label}</span>
                    {revealed && (
                      <span className="blind-badge" data-spotify={isSpotify}>
                        {isSpotify ? "Spotify Dithered" : "True Fisher-Yates"}
                      </span>
                    )}
                  </div>
                  <div className="blind-strip">
                    {q.map((track, idx) => {
                      const artist = ARTIST_MAP[track.artistId];
                      return (
                        <span
                          key={track.id}
                          className="blind-block"
                          data-collision={revealed && cols.has(idx)}
                          style={{ backgroundColor: artist.color, color: artist.ink }}
                        >
                          {artist.short}
                        </span>
                      );
                    })}
                  </div>
                  {revealed && (
                    <div className="blind-stats">
                      {countAdjacentRepeats(q)} adjacent repeats · {computeFeelsRandomScore(q)}/100 score
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {blindRound.picked !== null && (
            <div className="blind-result-bar">
              <span>
                {(blindRound.picked === "A") === blindRound.spotifyIsA
                  ? "Spot on — the smooth spacing and lack of artist clumps gave away the faked shuffle."
                  : "Tricked! Sometimes pure randomness happens to look smooth—or jitter lets a repeat slip into dithered shuffle."}
              </span>
              <button
                type="button"
                className="btn-primary btn-compact"
                onClick={() => {
                  playClick();
                  setBlindRound(makeBlindRound());
                }}
              >
                Next round
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
