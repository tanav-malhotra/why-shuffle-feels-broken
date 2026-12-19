import { useMemo, useState } from "react";
import { ARTIST_MAP, buildPlaylist, Track } from "../lib/artists";
import { countAdjacentRepeats, createRng, fisherYates, getCollisionIndices } from "../lib/algorithms";
import { playClash, playClick, playTone } from "../lib/audio";
import { ArtistMark } from "./ArtistMark";

const HERO_BASE_PLAYLIST = buildPlaylist({
  koda: 3,
  milo: 3,
  sora: 3,
  juno: 3,
});

function createInitialQueue(): Track[] {
  const rng = createRng(4207);
  return fisherYates(HERO_BASE_PLAYLIST, rng);
}

interface RunBadge {
  align: "gap" | "center";
  label: string;
}

function getRunBadges(queue: Track[]): Map<number, RunBadge> {
  const badges = new Map<number, RunBadge>();
  let start = 0;

  while (start < queue.length) {
    let end = start;
    while (end + 1 < queue.length && queue[end + 1].artistId === queue[start].artistId) {
      end++;
    }
    const len = end - start + 1;
    if (len >= 2) {
      if (len % 2 === 0) {
        const anchor = start + len / 2 - 1;
        badges.set(anchor, {
          align: "gap",
          label: len === 2 ? "Repeat" : `${len}× Repeat`,
        });
      } else {
        const anchor = start + Math.floor(len / 2);
        badges.set(anchor, {
          align: "center",
          label: `${len}× Repeat`,
        });
      }
    }
    start = end + 1;
  }

  return badges;
}

export function HeroDeck() {
  const [queue, setQueue] = useState<Track[]>(createInitialQueue);
  const [shuffleCount, setShuffleCount] = useState(1);
  const [repeatShuffles, setRepeatShuffles] = useState(() =>
    countAdjacentRepeats(createInitialQueue()) > 0 ? 1 : 0
  );
  const [hoveredArtist, setHoveredArtist] = useState<string | null>(null);
  const [spinTick, setSpinTick] = useState(0);

  const collisions = useMemo(() => getCollisionIndices(queue), [queue]);
  const repeatPairs = useMemo(() => countAdjacentRepeats(queue), [queue]);
  const runBadges = useMemo(() => getRunBadges(queue), [queue]);

  function handleShuffle() {
    const next = fisherYates(HERO_BASE_PLAYLIST);
    const repeats = countAdjacentRepeats(next);
    setQueue(next);
    setShuffleCount((c) => c + 1);
    setSpinTick((t) => t + 1);
    if (repeats > 0) {
      setRepeatShuffles((r) => r + 1);
      playClash();
    } else {
      playClick();
    }
  }

  return (
    <div className="deck-panel hero-deck">
      <div className="deck-header">
        <div className="deck-title-group">
          <span className="status-led" data-active={repeatPairs > 0 ? "alert" : "ok"} />
          <span className="deck-label">12-track test queue · 4 artists, 3 songs each</span>
        </div>
        <div className="deck-readout-row">
          <span className="mono-chip">Shuffles: {shuffleCount}</span>
          <span className="mono-chip" data-tone={repeatPairs > 0 ? "danger" : "good"}>
            Repeats now: {repeatPairs}
          </span>
        </div>
      </div>

      <div className="hero-strip-wrap">
        <div className="hero-track-grid" key={spinTick}>
          {queue.map((track, idx) => {
            const artist = ARTIST_MAP[track.artistId];
            const isCollision = collisions.has(idx);
            const badge = runBadges.get(idx);
            const dimmed = hoveredArtist !== null && hoveredArtist !== track.artistId;

            return (
              <div className="hero-track-slot" key={track.id}>
                {badge && (
                  <span
                    className="clash-bridge"
                    data-align={badge.align}
                    aria-hidden="true"
                  >
                    {badge.label}
                  </span>
                )}
                <button
                  type="button"
                  className="track-tile"
                  data-collision={isCollision}
                  data-dimmed={dimmed}
                  style={{
                    backgroundColor: artist.color,
                    color: artist.ink,
                  }}
                  onMouseEnter={() => setHoveredArtist(track.artistId)}
                  onMouseLeave={() => setHoveredArtist(null)}
                  onFocus={() => setHoveredArtist(track.artistId)}
                  onBlur={() => setHoveredArtist(null)}
                  onClick={() => playTone(artist.freq, 0.09, "triangle", 0.07)}
                  title={`${artist.name} — ${track.title}`}
                >
                  <span className="track-slot-num">{String(idx + 1).padStart(2, "0")}</span>
                  <ArtistMark shape={artist.shape} size={14} color={artist.ink} />
                  <span className="track-short">{artist.short}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <div className="hero-deck-footer">
        <div className="legend-row">
          {["koda", "milo", "sora", "juno"].map((id) => {
            const artist = ARTIST_MAP[id];
            return (
              <button
                type="button"
                key={id}
                className="legend-pill"
                data-active={hoveredArtist === id}
                onMouseEnter={() => setHoveredArtist(id)}
                onMouseLeave={() => setHoveredArtist(null)}
                onClick={() => {
                  setHoveredArtist((prev) => (prev === id ? null : id));
                  playTone(artist.freq, 0.08, "triangle", 0.06);
                }}
              >
                <span className="legend-swatch" style={{ backgroundColor: artist.color }} />
                <span>{artist.name}</span>
              </button>
            );
          })}
        </div>

        <div className="hero-actions">
          <span className="tally-text">
            {repeatShuffles} of {shuffleCount} {shuffleCount === 1 ? "shuffle" : "shuffles"} put the same artist back-to-back
          </span>
          <button type="button" className="btn-primary" onClick={handleShuffle}>
            Shuffle again
          </button>
        </div>
      </div>
    </div>
  );
}
