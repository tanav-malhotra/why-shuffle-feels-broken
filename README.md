# Why "Shuffle" Never Feels Random

An interactive explorable explanation about why truly random playlists feel broken—and how streaming apps use dithering and jitter to make shuffle *feel* random.

## What You Can Play With

1. **Live Shuffle Deck** — Shuffle a 12-track playlist and see how frequently unbiased randomness places the same artist back-to-back.
2. **Human Randomness Test** — Try faking 20 coin flips and compare your alternation rate and streaks against real random coins.
3. **Fisher-Yates Collision Lab** — Step through the Fisher-Yates swap algorithm one index at a time and run 1,000-trial simulations to inspect artist repeat probabilities.
4. **Spotify-Style Dithered Shuffle Workbench** — Tune horizontal jitter and phase offsets across artist timelines and watch tracks project into the merged queue.
5. **Shuffle Sandbox & Blind Taste Test** — Build uneven playlists to expose bugs in naive "no-repeat" rules, benchmark four shuffle algorithms, and test whether you can tell real random from dithered shuffle.

## Run Locally

```bash
npm install
npm run dev
```

## Build for Production

```bash
npm run build
```
