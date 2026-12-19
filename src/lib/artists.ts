export type ArtistShape = "circle" | "square" | "triangle" | "diamond" | "bars" | "ring";

export interface Artist {
  id: string;
  name: string;
  short: string;
  color: string;
  ink: string;
  tint: string;
  shape: ArtistShape;
  freq: number;
  tracks: string[];
}

export interface Track {
  id: string;
  artistId: string;
  title: string;
  index: number;
}

export const ARTISTS: Artist[] = [
  {
    id: "koda",
    name: "Koda",
    short: "KD",
    color: "#1D4ED8",
    ink: "#FFFFFF",
    tint: "#DBEAFE",
    shape: "circle",
    freq: 329.63,
    tracks: ["Night Bus", "Blue Static", "4AM Signal", "Subway Echo", "Cold Neon", "Rain Check", "Last Train", "Overpass", "Tunnel Vision", "Late Fare"],
  },
  {
    id: "milo",
    name: "Milo Vance",
    short: "MV",
    color: "#DC2626",
    ink: "#FFFFFF",
    tint: "#FEE2E2",
    shape: "square",
    freq: 392.0,
    tracks: ["Redline", "Cassette Hum", "Tape Hiss", "Side B", "Fast Forward", "Static Bloom", "Rewind", "Hotwire", "Paper Ticket", "B-Side"],
  },
  {
    id: "sora",
    name: "Sora Club",
    short: "SC",
    color: "#059669",
    ink: "#FFFFFF",
    tint: "#D1FAE5",
    shape: "triangle",
    freq: 440.0,
    tracks: ["Greenhouse", "Fern Loop", "Park Bench", "Soda Pop", "Sunroom", "Daylight", "Glass Roof", "Bicycle Bell", "Kite String", "Clover"],
  },
  {
    id: "juno",
    name: "Juno Drive",
    short: "JD",
    color: "#D97706",
    ink: "#111315",
    tint: "#FEF3C7",
    shape: "diamond",
    freq: 493.88,
    tracks: ["Amber Glow", "Parking Lot", "Dashboard", "Sunset Strip", "Highway 9", "Sodium Lamp", "Toll Booth", "Headlights", "Exit 42", "Detour"],
  },
  {
    id: "nora",
    name: "Nora & Co.",
    short: "NC",
    color: "#7C3AED",
    ink: "#FFFFFF",
    tint: "#EDE9FE",
    shape: "bars",
    freq: 523.25,
    tracks: ["Violet Hour", "Loft Window", "Polaroid", "Velvet Floor", "Basement Set", "Midnight Tea", "Vinyl Crack", "Mirror Ball", "Encore", "Afterparty"],
  },
  {
    id: "tala",
    name: "Tala",
    short: "TL",
    color: "#0E7490",
    ink: "#FFFFFF",
    tint: "#CFFAFE",
    shape: "ring",
    freq: 587.33,
    tracks: ["Tide Pool", "Harbor Fog", "Salt Air", "Pier Light", "Driftwood", "Low Tide", "Buoy Bell", "Breakwater", "Ferry Deck", "Seafoam"],
  },
];

export const ARTIST_MAP: Record<string, Artist> = Object.fromEntries(
  ARTISTS.map((a) => [a.id, a])
);

export function buildPlaylist(counts: Record<string, number>): Track[] {
  const result: Track[] = [];
  for (const artist of ARTISTS) {
    const count = counts[artist.id] ?? 0;
    for (let i = 0; i < count; i++) {
      result.push({
        id: `${artist.id}-${i + 1}`,
        artistId: artist.id,
        title: artist.tracks[i % artist.tracks.length],
        index: i + 1,
      });
    }
  }
  return result;
}
