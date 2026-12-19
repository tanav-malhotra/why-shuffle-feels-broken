import { useState } from "react";
import { ClumpLab } from "./components/ClumpLab";
import { CoinFlipGame } from "./components/CoinFlipGame";
import { DitherWorkbench } from "./components/DitherWorkbench";
import { HeroDeck } from "./components/HeroDeck";
import { ShuffleSandbox } from "./components/ShuffleSandbox";
import { isSoundEnabled, playClick, setSoundEnabled } from "./lib/audio";

export function App() {
  const [soundOn, setSoundOn] = useState(isSoundEnabled);

  function toggleSound() {
    const next = !soundOn;
    setSoundEnabled(next);
    setSoundOn(next);
    if (next) playClick();
  }

  return (
    <div className="page-shell">
      <header className="top-bar">
        <div className="top-bar-inner">
          <div className="brand-mark">
            <span className="brand-blocks" aria-hidden="true">
              <i style={{ background: "#1D4ED8" }} />
              <i style={{ background: "#DC2626" }} />
              <i style={{ background: "#059669" }} />
              <i style={{ background: "#D97706" }} />
            </span>
            <span className="brand-title">Shuffle Lab</span>
          </div>

          <nav className="chapter-nav" aria-label="Chapters">
            <a href="#bias">1. Human bias</a>
            <a href="#clumps">2. Clumping</a>
            <a href="#dither">3. The trick</a>
            <a href="#sandbox">4. Sandbox</a>
          </nav>

          <button
            type="button"
            className="sound-toggle"
            data-on={soundOn}
            onClick={toggleSound}
            aria-pressed={soundOn}
          >
            <span className="sound-dot" />
            <span>{soundOn ? "Audio on" : "Audio off"}</span>
          </button>
        </div>
      </header>

      <main>
        <section className="hero-section">
          <div className="prose-col">
            <h1 className="hero-title">Why &ldquo;Shuffle&rdquo; never feels random</h1>
            <p className="hero-lead">
              You hit shuffle on a playlist, hear the same artist twice within ten minutes, and
              swear the algorithm is broken. It isn&apos;t. True randomness loves repeating
              itself—so much that Spotify had to fake it.
            </p>
            <p className="hero-sub">
              Press <strong>Shuffle again</strong> a few times below. Watch how rarely a completely
              fair 12-song shuffle finishes without putting an artist back-to-back.
            </p>
          </div>

          <div className="wide-col">
            <HeroDeck />
          </div>
        </section>

        <section id="bias" className="story-section">
          <div className="prose-col">
            <h2>1. Your brain is terrible at faking random</h2>
            <p>
              Before blaming music apps, try being the random number generator yourself. Picture a
              normal coin and click <strong>Heads</strong> or <strong>Tails</strong> twenty times in
              whatever sequence feels most realistically random.
            </p>
          </div>

          <div className="wide-col">
            <CoinFlipGame />
          </div>

          <div className="prose-col">
            <p>
              Almost everyone makes the exact same mistake: after two Heads in a row, your brain
              whispers <em>&ldquo;okay, Tails is due.&rdquo;</em> Psychologists call this{" "}
              <strong>alternation bias</strong>. A fair coin has no memory—its chance of repeating
              the previous flip is always 50%, which means long streaks happen constantly.
            </p>
          </div>
        </section>

        <section id="clumps" className="story-section">
          <div className="prose-col">
            <h2>2. Fair shuffle loves artist clumps</h2>
            <p>
              In code, the gold-standard unbiased shuffle is the{" "}
              <strong>Fisher-Yates algorithm</strong>. Starting from the last song, it picks a
              random earlier song and swaps them into place. Every single possible playlist order
              has the exact same odds.
            </p>
            <p>
              Sounds ideal—until you count how many of those orderings contain back-to-back songs by
              the same artist. Step through the swaps below, then run 1,000 fair shuffles at once.
            </p>
          </div>

          <div className="wide-col">
            <ClumpLab />
          </div>

          <div className="prose-col">
            <p>
              With just 5 artists and 4 songs each, roughly <strong>95%</strong> of mathematically
              perfect shuffles have at least one artist collision, and about{" "}
              <strong>one in four</strong> play the same artist three times in a row. When Apple
              launched the iPod Shuffle, so many listeners complained about repeats that Steve Jobs
              joked they were making shuffle{" "}
              <em>&ldquo;less random to make it feel more random.&rdquo;</em>
            </p>
          </div>
        </section>

        <section id="dither" className="story-section">
          <div className="prose-col">
            <h2>3. How Spotify actually fakes shuffle</h2>
            <p>
              In 2014, Spotify engineers faced the same complaints and borrowed an idea from 1970s
              newspaper printing called <strong>dithering</strong>—the art of scattering ink dots so
              they look evenly mixed without forming blocky grids.
            </p>
            <p>
              Instead of throwing every song into one bag, the algorithm gives each artist their own
              timeline from <code>0.0</code> to <code>1.0</code>, spaces that artist&apos;s songs
              evenly apart, shifts the whole lane by a random start offset, and nudges each song
              with a touch of <strong>jitter</strong>. Sort all tracks along the merged line, and
              you get your playback queue.
            </p>
            <p>
              Drag the <strong>Jitter</strong> slider below from 0% to 100% and watch the drop lines
              rearrange the final queue in real time.
            </p>
          </div>

          <div className="wide-col">
            <DitherWorkbench />
          </div>

          <div className="prose-col">
            <p>
              Notice the sweet spot around <strong>25%–45% jitter</strong>: too low and listeners
              hear a predictable cycle (<code>A B C D A B C D</code>); too high and songs drift into
              each other&apos;s territory, bringing clumps right back.
            </p>
          </div>
        </section>

        <section id="sandbox" className="story-section">
          <div className="prose-col">
            <h2>4. Try breaking other shuffle algorithms</h2>
            <p>
              You might wonder: why go through all that timeline math instead of a simple rule like{" "}
              <em>&ldquo;never play the same artist twice in a row&rdquo;</em>?
            </p>
            <p>
              Load the <strong>Favorite album (9-3-3-3)</strong> preset below under{" "}
              <strong>Naive &ldquo;No Repeat&rdquo; Rule</strong> and look at the very end of the
              queue. Blocking repeats locally burns through the smaller artists early—trapping a
              giant pile of your favorite artist&apos;s leftover tracks right at the tail. Then
              switch to the <strong>Blind taste test</strong> to see if your eyes can spot Spotify&apos;s
              trick.
            </p>
          </div>

          <div className="wide-col">
            <ShuffleSandbox />
          </div>
        </section>
      </main>

      <footer className="page-footer">
        <div className="prose-col footer-inner">
          <p>
            True randomness isn&apos;t smooth—it&apos;s lumpy, streaky, and indifferent to what
            played five seconds ago. The next time shuffle feels effortlessly varied, thank a little
            carefully measured fake randomness.
          </p>
        </div>
      </footer>
    </div>
  );
}
