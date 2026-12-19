import { useEffect, useMemo, useRef, useState } from "react";
import { ARTIST_MAP, ARTISTS, buildPlaylist, Track } from "../lib/artists";
import {
  countAdjacentRepeats,
  fisherYates,
  generateFisherYatesSteps,
  getCollisionIndices,
  MonteCarloSummary,
  runFisherYatesTrials,
  SwapStep,
} from "../lib/algorithms";
import { playClash, playClick, playTone } from "../lib/audio";
import { ArtistMark } from "./ArtistMark";

function makeBalancedPlaylist(artistCount: number, tracksEach: number): Track[] {
  const counts: Record<string, number> = {};
  ARTISTS.slice(0, artistCount).forEach((artist) => {
    counts[artist.id] = tracksEach;
  });
  return buildPlaylist(counts);
}

export function ClumpLab() {
  const [artistCount, setArtistCount] = useState(5);
  const [tracksEach, setTracksEach] = useState(4);

  const basePlaylist = useMemo(
    () => makeBalancedPlaylist(artistCount, tracksEach),
    [artistCount, tracksEach]
  );

  const [queue, setQueue] = useState<Track[]>(() => fisherYates(makeBalancedPlaylist(5, 4)));
  const [steps, setSteps] = useState<SwapStep[] | null>(null);
  const [stepIdx, setStepIdx] = useState(-1);
  const [playingSteps, setPlayingSteps] = useState(false);
  const [summary, setSummary] = useState<MonteCarloSummary>(() =>
    runFisherYatesTrials(makeBalancedPlaylist(5, 4), 1000)
  );

  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setPlayingSteps(false);
    setSteps(null);
    setStepIdx(-1);
    setQueue(fisherYates(basePlaylist));
    setSummary(runFisherYatesTrials(basePlaylist, 1000));
  }, [basePlaylist]);

  useEffect(() => {
    if (!playingSteps || !steps) return;
    if (stepIdx >= steps.length - 1) {
      setPlayingSteps(false);
      return;
    }
    timerRef.current = window.setTimeout(() => {
      const nextIdx = stepIdx + 1;
      setStepIdx(nextIdx);
      setQueue(steps[nextIdx].snapshot);
      const swappedTrack = steps[nextIdx].snapshot[steps[nextIdx].i];
      playTone(ARTIST_MAP[swappedTrack.artistId].freq, 0.04, "sine", 0.045);
    }, 240);

    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, [playingSteps, steps, stepIdx]);

  const activeSwap = steps && stepIdx >= 0 ? steps[stepIdx] : null;
  const collisions = useMemo(() => getCollisionIndices(queue), [queue]);
  const repeatCount = useMemo(() => countAdjacentRepeats(queue), [queue]);
  const maxHistogramVal = Math.max(1, ...summary.histogram);

  function handleInstantShuffle() {
    setPlayingSteps(false);
    setSteps(null);
    setStepIdx(-1);
    const next = fisherYates(basePlaylist);
    setQueue(next);
    if (countAdjacentRepeats(next) > 0) {
      playClash();
    } else {
      playClick();
    }
  }

  function handleStartWalkthrough() {
    const generated = generateFisherYatesSteps(basePlaylist);
    setSteps(generated);
    setStepIdx(0);
    setQueue(generated[0].snapshot);
    setPlayingSteps(true);
    playClick();
  }

  function handleStepForward() {
    setPlayingSteps(false);
    if (!steps) {
      const generated = generateFisherYatesSteps(basePlaylist);
      setSteps(generated);
      setStepIdx(0);
      setQueue(generated[0].snapshot);
      return;
    }
    if (stepIdx < steps.length - 1) {
      const next = stepIdx + 1;
      setStepIdx(next);
      setQueue(steps[next].snapshot);
      playClick();
    }
  }

  function handleRerunTrials() {
    playClick();
    setSummary(runFisherYatesTrials(basePlaylist, 1000));
  }

  return (
    <div className="deck-panel">
      <div className="deck-header">
        <div className="deck-title-group">
          <span className="deck-label">
            Fisher-Yates lab · {basePlaylist.length} songs ({artistCount} artists × {tracksEach})
          </span>
        </div>
        <div className="deck-readout-row">
          <span className="mono-chip" data-tone={repeatCount > 0 ? "danger" : "good"}>
            Adjacent repeats: {repeatCount}
          </span>
        </div>
      </div>

      <div className="slider-bar">
        <label className="slider-field">
          <div className="slider-meta">
            <span>Artists in playlist</span>
            <span className="mono-val">{artistCount}</span>
          </div>
          <input
            type="range"
            min={3}
            max={6}
            value={artistCount}
            onChange={(e) => setArtistCount(Number(e.target.value))}
          />
        </label>

        <label className="slider-field">
          <div className="slider-meta">
            <span>Songs per artist</span>
            <span className="mono-val">{tracksEach}</span>
          </div>
          <input
            type="range"
            min={2}
            max={6}
            value={tracksEach}
            onChange={(e) => setTracksEach(Number(e.target.value))}
          />
        </label>
      </div>

      <div className="clump-queue-wrap">
        <div className="clump-queue">
          {queue.map((track, idx) => {
            const artist = ARTIST_MAP[track.artistId];
            const isSwappedI = activeSwap?.i === idx;
            const isSwappedJ = activeSwap?.j === idx;
            const isLocked = activeSwap ? idx > activeSwap.i : false;
            const isCollision = !activeSwap && collisions.has(idx);

            return (
              <div
                key={`${track.id}-${idx}`}
                className="clump-chip"
                data-collision={isCollision}
                data-swap={isSwappedI ? "i" : isSwappedJ ? "j" : "none"}
                data-locked={isLocked}
                style={{
                  backgroundColor: artist.color,
                  color: artist.ink,
                }}
                title={`${idx + 1}. ${artist.name} — ${track.title}`}
              >
                <ArtistMark shape={artist.shape} size={12} color={artist.ink} />
                <span>{artist.short}</span>
              </div>
            );
          })}
        </div>

        <div className="step-caption">
          {activeSwap ? (
            <span>
              Step {stepIdx + 1} of {steps?.length}: picked random index{" "}
              <strong>#{activeSwap.j + 1}</strong> and swapped it into slot{" "}
              <strong>#{activeSwap.i + 1}</strong>. Locked slots sit on the right.
            </span>
          ) : (
            <span>
              Every ordering out of {basePlaylist.length}! possibilities gets the exact same probability—including clumpy ones.
            </span>
          )}
        </div>
      </div>

      <div className="action-bar">
        <button type="button" className="btn-primary" onClick={handleInstantShuffle}>
          Run 1 true shuffle
        </button>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => (playingSteps ? setPlayingSteps(false) : handleStartWalkthrough())}
        >
          {playingSteps ? "Pause steps" : "Animate Fisher-Yates"}
        </button>
        <button
          type="button"
          className="btn-secondary"
          onClick={handleStepForward}
          disabled={Boolean(steps && stepIdx >= steps.length - 1)}
        >
          Next swap
        </button>
        <button type="button" className="btn-secondary" onClick={handleRerunTrials}>
          Re-run 1,000 trials
        </button>
      </div>

      <div className="monte-carlo-panel">
        <div className="mc-headline-col">
          <div className="mc-big-stat">{summary.withRepeatPct}%</div>
          <p className="mc-stat-desc">
            of 1,000 fair shuffles put at least two songs by the same artist back-to-back.
          </p>
          <div className="mc-sub-stats">
            <div>
              <span className="mc-sub-label">Avg repeats / shuffle</span>
              <span className="mc-sub-val">{summary.avgRepeats}</span>
            </div>
            <div>
              <span className="mc-sub-label">3+ in a row</span>
              <span className="mc-sub-val">{summary.maxRunThreePlusPct}%</span>
            </div>
          </div>
        </div>

        <div className="mc-chart-col">
          <div className="mc-chart-title">Distribution of back-to-back repeats across 1,000 shuffles</div>
          <div className="mc-bars">
            {summary.histogram.map((count, bucket) => {
              const pct = Math.round((count / summary.trials) * 100);
              const heightPct = Math.max(4, Math.round((count / maxHistogramVal) * 100));
              return (
                <div className="mc-bar-col" key={bucket}>
                  <span className="mc-bar-pct">{pct}%</span>
                  <div className="mc-bar-well">
                    <div
                      className="mc-bar-fill"
                      data-zero={bucket === 0}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="mc-bar-label">{bucket === 6 ? "6+" : bucket}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
