/**
 * Signature Stripi-inspired organic SVG gradient mesh backdrop (DESIGN.md).
 * Renders layered blurred organic blobs transitioning across the documented
 * palette stops: pastel cream (#f5e9d4) -> warm sherbet (#f2a65a / #9b6829) ->
 * lavender (#b9b9f9) -> electric indigo (#533afd) -> ruby (#ea2261) -> magenta (#f96bee).
 */
export function GradientMeshBackdrop({
  height = 540,
  compact = false,
}: {
  height?: number;
  compact?: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        height: compact ? '100%' : `${height}px`,
        overflow: 'hidden',
        pointerEvents: 'none',
        zIndex: 0,
        maskImage: compact
          ? undefined
          : 'linear-gradient(to bottom, rgba(0,0,0,1) 62%, rgba(0,0,0,0) 100%)',
        WebkitMaskImage: compact
          ? undefined
          : 'linear-gradient(to bottom, rgba(0,0,0,1) 62%, rgba(0,0,0,0) 100%)',
      }}
    >
      <svg
        viewBox="0 0 1440 600"
        preserveAspectRatio="xMidYMid slice"
        style={{ width: '100%', height: '100%', display: 'block' }}
      >
        <defs>
          <filter id="paylink-mesh-blur" x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="72" />
          </filter>
          <linearGradient id="paylink-base-wash" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#f5e9d4" stopOpacity="0.95" />
            <stop offset="32%" stopColor="#f8c89e" stopOpacity="0.7" />
            <stop offset="60%" stopColor="#b9b9f9" stopOpacity="0.72" />
            <stop offset="85%" stopColor="#f96bee" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#ea2261" stopOpacity="0.4" />
          </linearGradient>
        </defs>

        <rect width="1440" height="600" fill="url(#paylink-base-wash)" />

        <g filter="url(#paylink-mesh-blur)">
          {/* Pastel Cream organic blob (left) */}
          <path
            d="M-120,80 C120,-90 420,40 460,260 C500,480 180,540 -40,420 C-220,320 -260,180 -120,80 Z"
            fill="#f5e9d4"
            opacity="0.95"
          />
          {/* Warm Sherbet / Lemon accent blob */}
          <path
            d="M220,-40 C420,-120 690,10 660,210 C630,410 380,420 240,300 C120,190 80,20 220,-40 Z"
            fill="#f4a261"
            opacity="0.62"
          />
          {/* Lavender mid-wash */}
          <path
            d="M520,20 C760,-100 1020,20 980,260 C940,480 680,460 540,320 C420,200 380,90 520,20 Z"
            fill="#b9b9f9"
            opacity="0.88"
          />
          {/* Electric Indigo signature anchor */}
          <path
            d="M780,-60 C1020,-120 1240,60 1160,260 C1080,460 820,420 740,260 C660,100 660,-20 780,-60 Z"
            fill="#533afd"
            opacity="0.58"
          />
          {/* Ruby pink right sweep */}
          <path
            d="M1080,40 C1290,-80 1560,60 1520,290 C1480,500 1200,520 1060,360 C940,220 960,110 1080,40 Z"
            fill="#ea2261"
            opacity="0.52"
          />
          {/* Magenta luminous highlight */}
          <ellipse cx="1220" cy="110" rx="220" ry="150" fill="#f96bee" opacity="0.48" />
          {/* Soft white veil at lower third to lift foreground type */}
          <ellipse cx="720" cy="570" rx="820" ry="180" fill="#ffffff" opacity="0.9" />
        </g>
      </svg>
    </div>
  );
}
