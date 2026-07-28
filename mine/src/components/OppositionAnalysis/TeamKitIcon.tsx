// A tiny inline jersey — shirt + shorts — sized like a text character/emoji,
// colored with that team's actual kit colors (read off the broadcast video
// itself, see identifyTeams in aiTacticsApi.ts) rather than a generic
// swatch, so "Team A" reads as recognizably that team at a glance.
export interface KitColors { shirt: string; shorts: string }

interface Props {
  shirtColor: string;
  shortsColor: string;
  size?: number;
  title?: string;
}

export function TeamKitIcon({ shirtColor, shortsColor, size = 16, title }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className="oppo-kit-icon"
      role="img"
      aria-label={title ?? 'Team kit'}
    >
      {title && <title>{title}</title>}
      {/* short-sleeve shirt: collar notch, two sleeves, body */}
      <polygon
        points="9,3 15,3 12,5.5 12,5.5 5,4 2,7 7,9.5 7,17 17,17 17,9.5 22,7 19,4"
        fill={shirtColor}
        stroke="rgba(0,0,0,.35)"
        strokeWidth="0.6"
        strokeLinejoin="round"
      />
      {/* shorts: waistband split into two legs */}
      <polygon
        points="7,19 17,19 17,23 13.2,23 12,20.5 10.8,23 7,23"
        fill={shortsColor}
        stroke="rgba(0,0,0,.35)"
        strokeWidth="0.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}
