import { useEffect, useMemo, useState } from "react";
import { analyzeCoinFlips, CoinSide, generateRealCoinFlips } from "../lib/algorithms";
import { playClick, playFlip } from "../lib/audio";

const TARGET_FLIPS = 20;

function getLongRunIndices(flips: CoinSide[], minLen = 4): Set<number> {
  const result = new Set<number>();
  let start = 0;
  while (start < flips.length) {
    let end = start;
    while (end + 1 < flips.length && flips[end + 1] === flips[start]) {
      end++;
    }
    if (end - start + 1 >= minLen) {
      for (let i = start; i <= end; i++) result.add(i);
    }
    start = end + 1;
  }
  return result;
}

export function CoinFlipGame() {
  const [flips, setFlips] = useState<CoinSide[]>([]);
  const [revealed, setRevealed] = useState(false);
  const [realCoins, setRealCoins] = useState<CoinSide[][]>(() => [
    generateRealCoinFlips(TARGET_FLIPS),
    generateRealCoinFlips(TARGET_FLIPS),
    generateRealCoinFlips(TARGET_FLIPS),
  ]);

  const analysis = useMemo(() => analyzeCoinFlips(flips), [flips]);
  const userLongRuns = useMemo(() => getLongRunIndices(flips, 3), [flips]);
  const done = flips.length >= TARGET_FLIPS;

  useEffect(() => {
    if (done && !revealed) {
      setRevealed(true);
    }
  }, [done, revealed]);

  function addFlip(side: CoinSide) {
    if (flips.length >= TARGET_FLIPS) return;
    playFlip(side === "H");
    setFlips((prev) => [...prev, side]);
  }

  function handleUndo() {
    if (flips.length === 0) return;
    playClick();
    setFlips((prev) => prev.slice(0, -1));
    if (flips.length <= TARGET_FLIPS) setRevealed(false);
  }

  function handleReset() {
    playClick();
    setFlips([]);
    setRevealed(false);
  }

  function rerollRealCoins() {
    playClick();
    setRealCoins([
      generateRealCoinFlips(TARGET_FLIPS),
      generateRealCoinFlips(TARGET_FLIPS),
      generateRealCoinFlips(TARGET_FLIPS),
    ]);
  }

  return (
    <div className="deck-panel">
      <div className="deck-header">
        <div className="deck-title-group">
          <span className="deck-label">Fake a 20-flip coin sequence</span>
        </div>
        <div className="deck-readout-row">
          <span className="mono-chip">
            {flips.length} / {TARGET_FLIPS} flips
          </span>
        </div>
      </div>

      <div className="coin-controls">
        <div className="coin-button-pair">
          <button
            type="button"
            className="coin-btn coin-btn-heads"
            onClick={() => addFlip("H")}
            disabled={done}
          >
            <span className="coin-glyph">H</span>
            <span>Heads</span>
          </button>
          <button
            type="button"
            className="coin-btn coin-btn-tails"
            onClick={() => addFlip("T")}
            disabled={done}
          >
            <span className="coin-glyph">T</span>
            <span>Tails</span>
          </button>
        </div>

        <div className="coin-secondary-actions">
          <button type="button" className="btn-secondary" onClick={handleUndo} disabled={flips.length === 0}>
            Undo
          </button>
          <button type="button" className="btn-secondary" onClick={handleReset} disabled={flips.length === 0}>
            Start over
          </button>
          {flips.length >= 10 && !revealed && (
            <button type="button" className="btn-secondary" onClick={() => setRevealed(true)}>
              Analyze now
            </button>
          )}
        </div>
      </div>

      <div className="coin-tape" role="list" aria-label="Your coin sequence">
        {Array.from({ length: TARGET_FLIPS }).map((_, idx) => {
          const val = flips[idx];
          const inStreak = revealed && userLongRuns.has(idx);
          return (
            <div
              key={idx}
              role="listitem"
              className="coin-slot"
              data-side={val ?? "empty"}
              data-streak={inStreak}
            >
              {val ?? idx + 1}
            </div>
          );
        })}
      </div>

      {!revealed && (
        <p className="panel-hint">
          {flips.length === 0
            ? "Click Heads or Tails 20 times in whatever order feels genuinely random to you."
            : `${TARGET_FLIPS - flips.length} more ${TARGET_FLIPS - flips.length === 1 ? "flip" : "flips"} to reveal the bias detector.`}
        </p>
      )}

      {revealed && (
        <div className="coin-results">
          <div className="verdict-banner" data-caught={analysis.caughtHuman}>
            <div>
              <h3 className="verdict-title">{analysis.verdictTitle}</h3>
              <p className="verdict-body">{analysis.verdictBody}</p>
            </div>
            <div className="verdict-metrics">
              <div className="metric-box">
                <span className="metric-label">Switch rate</span>
                <span className="metric-value">{analysis.switchRate}%</span>
                <span className="metric-sub">Real coin: ~50%</span>
              </div>
              <div className="metric-box">
                <span className="metric-label">Longest streak</span>
                <span className="metric-value">{analysis.longestRun}</span>
                <span className="metric-sub">Real coin: ~4.1</span>
              </div>
            </div>
          </div>

          <div className="switch-meter">
            <div className="switch-meter-labels">
              <span>Clumpy (0% switch)</span>
              <span>Fair coin (50%)</span>
              <span>Alternating (100%)</span>
            </div>
            <div className="switch-meter-track">
              <div className="switch-fair-zone" />
              <div className="switch-marker" style={{ left: `${analysis.switchRate}%` }}>
                <span>You: {analysis.switchRate}%</span>
              </div>
            </div>
          </div>

          <div className="real-coins-block">
            <div className="real-coins-header">
              <span>Compare against three actual random coins (streaks of 4+ highlighted)</span>
              <button type="button" className="btn-secondary btn-compact" onClick={rerollRealCoins}>
                Flip 3 new coins
              </button>
            </div>
            <div className="real-coins-list">
              {realCoins.map((seq, rowIdx) => {
                const stats = analyzeCoinFlips(seq);
                const streaks = getLongRunIndices(seq, 4);
                return (
                  <div className="real-coin-row" key={rowIdx}>
                    <div className="real-coin-mini-tape">
                      {seq.map((val, idx) => (
                        <span
                          key={idx}
                          className="mini-coin"
                          data-side={val}
                          data-streak={streaks.has(idx)}
                        >
                          {val}
                        </span>
                      ))}
                    </div>
                    <span className="real-coin-meta">
                      {stats.switchRate}% switch · max run {stats.longestRun}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
