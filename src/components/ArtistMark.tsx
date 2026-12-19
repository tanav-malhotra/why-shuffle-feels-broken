import { Circle, Diamond, Disc, Pause, Square, Triangle } from "lucide-react";
import { ArtistShape } from "../lib/artists";

interface ArtistMarkProps {
  shape: ArtistShape;
  size?: number;
  color?: string;
}

export function ArtistMark({ shape, size = 14, color = "currentColor" }: ArtistMarkProps) {
  switch (shape) {
    case "circle":
      return <Circle size={size} fill={color} color={color} strokeWidth={2} aria-hidden="true" />;
    case "square":
      return <Square size={size} fill={color} color={color} strokeWidth={2} aria-hidden="true" />;
    case "triangle":
      return <Triangle size={size} fill={color} color={color} strokeWidth={2} aria-hidden="true" />;
    case "diamond":
      return <Diamond size={size} fill={color} color={color} strokeWidth={2} aria-hidden="true" />;
    case "bars":
      return <Pause size={size} fill={color} color={color} strokeWidth={2.2} aria-hidden="true" />;
    case "ring":
      return <Disc size={size} color={color} strokeWidth={2.5} aria-hidden="true" />;
  }
}
