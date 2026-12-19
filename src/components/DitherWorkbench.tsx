import { useMemo, useState } from "react";
import { ARTIST_MAP, buildPlaylist } from "../lib/artists";
import {
  computeDitherLayout,
  computeFeelsRandomScore,
  computePredictability,
  countAdjacentRepeats,
  getCollisionIndices,
} from "../lib/algorithms";
import { playClick, playTone } from "../lib/audio";
import { ArtistMark } from "./ArtistMark";

const BALANCED_PLAYLIST = buildPlaylist({
  koda: 4,
  milo: 4,
  sora: 4,
  juno: 4,
});

const SKEWED_PLAYLIST = buildPlaylist({
  koda: 6,
  milo: 4,
  sora: 3,
  juno: 3,
});

const LANE_IDS = ["koda", "milo", "sora", "juno"];

export function DitherWorkbench() {
  const [jitter, setJitter] = useState(35);
  const [useOffset, setUseOffset] = useState(true);
  const [seed, setSeed] = useState(91823);
  const [skewed, setSkewed] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const playlist = skewed ? SKEWED_PLAYLIST : BALANCED_PLAYLIST;

  const { placed, queue } = useMemo(
    () =>
      computeDitherLayout(playlist, {
        jitter: jitter / 100,
        useOffset,
        seed,
      }),
    [playlist, jitter, useOffset, seed]
  );

  const repeats = useMemo(() => countAdjacentRepeats(queue), [queue]);
  const predictability = useMemo(() => computePredictability(queue), [queue]);
  const feelsRandom = useMemo(() => computeFeelsRandomScore(queue), [queue]);
  const collisions = useMemo(() => getCollisionIndices(queue), [queue]);

  const queueIndexById = useMemo(() => {
    const map = new Map<string, number>();
    queue.forEach((t, idx) => map.set(t.id, idx));
    return map;
  }, [queue]);

  const diagnosis = useMemo(() => {
    if (!useOffset && jitter < 15) {
      return "Too robotic: every artist starts together and repeats in a lockstep A-B-C-D cycle.";
    }
    if (jitter < 15) {
      return "Zero repeats, though the spacing between songs by the same artist is still noticeably regular.";
    }
    if (repeats === 0 && predictability < 48) {
      return "Sweet spot: artists stay nicely separated, yet the order feels unpredictable.";
    }
    if (jitter > 75) {
      return "Over-jittered: tracks slide far enough to cross neighbors, recreating clumpy pure-random repeats.";
    }
    if (repeats > 0) {
      return `Minor collision: ${repeats} adjacent ${repeats === 1 ? "repeat" : "repeats"} slipped through. Lower jitter slightly to separate them.`;
    }
    return "Balanced spread: even spacing across the timeline keeps clumps out of the queue.";
  }, [jitter, useOffset, repeats, predictability]);

  const chartLeft = 112;
  const chartRight = 836;
  const chartWidth = chartRight - chartLeft;
  const laneYs = [42, 92, 142, 192];
  const mergeRailY = 236;
  const slotRowY = 280;
  const slotWidth = chartWidth / queue.length;

  function toX(pos01: number): number {
    return chartLeft + pos01 * chartWidth;
  }

  return (
    <div className="deck-panel dither-panel">
      <div className="deck-header">
        <div className="deck-title-group">
          <span className="deck-label">Balanced dithered shuffle workbench</span>
        </div>
        <div className="deck-readout-row">
          <div className="segmented-mini" role="group" aria-label="Playlist balance">
            <button
              type="button"
              data-active={!skewed}
              onClick={() => {
                playClick();
                setSkewed(false);
              }}
            >
              Even (4×4)
            </button>
            <button
              type="button"
              data-active={skewed}
              onClick={() => {
                playClick();
                setSkewed(true);
              }}
            >
              Uneven (6-4-3-3)
            </button>
          </div>
          <button
            type="button"
            className="btn-secondary btn-compact"
            onClick={() => {
              playClick();
              setSeed((s) => (s * 1664525 + 1013904223) >>> 0);
            }}
          >
            New roll
          </button>
        </div>
      </div>

      <div className="dither-controls">
        <label className="slider-field dither-jitter-field">
          <div className="slider-meta">
            <span>Jitter (horizontal wiggle)</span>
            <span className="mono-val">{jitter}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={jitter}
            onChange={(e) => setJitter(Number(e.target.value))}
          />
          <div className="slider-ticks">
            <span>0% strict grid</span>
            <span>35% Spotify sweet spot</span>
            <span>100% chaotic</span>
          </div>
        </label>

        <div className="toggle-field">
          <button
            type="button"
            role="switch"
            aria-checked={useOffset}
            className="hardware-switch"
            data-on={useOffset}
            onClick={() => {
              playClick();
              setUseOffset((v) => !v);
            }}
          >
            <span className="switch-thumb" />
          </button>
          <div className="toggle-copy">
            <span className="toggle-title">Random start offset</span>
            <span className="toggle-desc">
              Shifts each artist&apos;s phase so the same artist doesn&apos;t always play first.
            </span>
          </div>
        </div>
      </div>

      <div className="dither-svg-wrap">
        <svg
          viewBox="0 0 860 322"
          className="dither-svg"
          role="img"
          aria-label="Multi-lane artist spacing timeline projecting into the merged playback queue"
        >
          {[0, 0.25, 0.5, 0.75, 1].map((tick) => {
            const x = toX(tick);
            return (
              <g key={tick}>
                <line x1={x} y1={18} x2={x} y2={244} stroke="#D4D8DF" strokeWidth="1" strokeDasharray="2 3" />
                <text x={x} y={13} textAnchor="middle" className="svg-tick-text">
                  {tick.toFixed(2)}
                </text>
              </g>
            );
          })}

          {LANE_IDS.map((artistId, laneIdx) => {
            const artist = ARTIST_MAP[artistId];
            const y = laneYs[laneIdx];
            return (
              <g key={artistId}>
                <rect x={12} y={y - 10} width={8} height={20} rx={2} fill={artist.color} />
                <text x={28} y={y + 4} className="svg-lane-label">
                  {artist.name}
                </text>
                <line x1={chartLeft} y1={y} x2={chartRight} y2={y} stroke="#CBD1DA" strokeWidth="2" />
              </g>
            );
          })}

          <text x={28} y={mergeRailY + 4} className="svg-lane-label-muted">
            Sort line
          </text>
          <line x1={chartLeft} y1={mergeRailY} x2={chartRight} y2={mergeRailY} stroke="#141619" strokeWidth="1.5" />

          <text x={28} y={slotRowY + 5} className="svg-lane-label">
            Final queue
          </text>

          {placed.map((item) => {
            const artist = ARTIST_MAP[item.artistId];
            const laneY = laneYs[item.laneIndex];
            const baseX = toX(item.basePos);
            const x = toX(item.pos);
            const qIdx = queueIndexById.get(item.track.id) ?? 0;
            const slotCenterX = chartLeft + (qIdx + 0.5) * slotWidth;
            const isHovered = hoveredId === item.track.id;
            const isDimmed = hoveredId !== null && !isHovered;

            return (
              <g
                key={item.track.id}
                opacity={isDimmed ? 0.22 : 1}
                style={{ cursor: "pointer", transition: "opacity 120ms ease" }}
                onMouseEnter={() => setHoveredId(item.track.id)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={() => playTone(artist.freq, 0.08, "triangle", 0.06)}
              >
                <line
                  x1={x}
                  y1={laneY + 9}
                  x2={x}
                  y2={mergeRailY}
                  stroke={artist.color}
                  strokeWidth={isHovered ? 2.2 : 1}
                  strokeOpacity={isHovered ? 0.95 : 0.35}
                  strokeDasharray={isHovered ? undefined : "3 3"}
                />
                <path
                  d={`M ${x} ${mergeRailY} C ${x} ${mergeRailY + 18}, ${slotCenterX} ${slotRowY - 26}, ${slotCenterX} ${slotRowY - 14}`}
                  fill="none"
                  stroke={artist.color}
                  strokeWidth={isHovered ? 2.4 : 1.15}
                  strokeOpacity={isHovered ? 0.95 : 0.45}
                />
                <circle
                  cx={baseX}
                  cy={laneY}
                  r={3.5}
                  fill="none"
                  stroke="#8C95A4"
                  strokeWidth="1.4"
                />
                <line
                  x1={baseX}
                  y1={laneY}
                  x2={x}
                  y2={laneY}
                  stroke={artist.color}
                  strokeWidth="2.4"
                  strokeOpacity="0.65"
                />
                <circle
                  cx={x}
                  cy={laneY}
                  r={isHovered ? 8.5 : 7}
                  fill={artist.color}
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
              </g>
            );
          })}

          {queue.map((track, idx) => {
            const artist = ARTIST_MAP[track.artistId];
            const x = chartLeft + idx * slotWidth + 2;
            const w = Math.max(10, slotWidth - 4);
            const isHovered = hoveredId === track.id;
            const isDimmed = hoveredId !== null && !isHovered;
            const isCollision = collisions.has(idx);

            return (
              <g
                key={track.id}
                opacity={isDimmed ? 0.25 : 1}
                style={{ cursor: "pointer", transition: "opacity 120ms ease" }}
                onMouseEnter={() => setHoveredId(track.id)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={() => playTone(artist.freq, 0.08, "triangle", 0.06)}
              >
                <rect
                  x={x}
                  y={slotRowY - 14}
                  width={w}
                  height={34}
                  rx={4}
                  fill={artist.color}
                  stroke={isCollision ? "#111315" : isHovered ? "#111315" : "none"}
                  strokeWidth={isCollision || isHovered ? 2.2 : 0}
                />
                <text
                  x={x + w / 2}
                  y={slotRowY + 7}
                  textAnchor="middle"
                  fill={artist.ink}
                  className="svg-slot-text"
                >
                  {artist.short}
                </text>
                {isCollision && (
                  <circle cx={x + w - 5} cy={slotRowY - 9} r={3.5} fill="#FFFFFF" stroke="#DC2626" strokeWidth="1.6" />
                )}
              </g>
            );
          })}
        </svg>
      </div>

      <div className="dither-inspector">
        {hoveredId ? (() => {
          const item = placed.find((p) => p.track.id === hoveredId)!;
          const artist = ARTIST_MAP[item.artistId];
          const qPos = (queueIndexById.get(hoveredId) ?? 0) + 1;
          return (
            <div className="inspector-pill">
              <span className="legend-swatch" style={{ backgroundColor: artist.color }} />
              <ArtistMark shape={artist.shape} size={13} color={artist.color} />
              <strong>{artist.name}</strong> — {item.track.title}
              <span className="mono-inline">
                slot #{qPos} · base {item.basePos.toFixed(2)} → jittered {item.pos.toFixed(2)}
              </span>
            </div>
          );
        })() : (
          <div className="inspector-pill muted">{diagnosis}</div>
        )}
      </div>

      <div className="gauge-grid">
        <div className="gauge-card">
          <span className="gauge-label">Back-to-back repeats</span>
          <span className="gauge-val" data-tone={repeats === 0 ? "good" : "danger"}>
            {repeats}
          </span>
        </div>
        <div className="gauge-card">
          <span className="gauge-label">Cycle predictability</span>
          <span className="gauge-val" data-tone={predictability > 55 ? "warn" : "neutral"}>
            {predictability}%
          </span>
        </div>
        <div className="gauge-card">
          <span className="gauge-label">&ldquo;Feels random&rdquo; score</span>
          <span className="gauge-val" data-tone={feelsRandom >= 80 ? "good" : feelsRandom >= 55 ? "warn" : "danger"}>
            {feelsRandom} / 100
          </span>
        </div>
      </div>
    </div>
  );
}
