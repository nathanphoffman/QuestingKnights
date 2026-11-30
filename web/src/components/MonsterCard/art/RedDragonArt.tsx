// Illustration for The Red Dragon. `uid` keeps the SVG pattern ids unique when
// the same card is on the page several times.
export default function RedDragonArt({ uid }: { uid: string }) {
  const diaper = `${uid}-diaper`
  const scales = `${uid}-scales`

  return (
    <svg viewBox="0 0 300 214" aria-hidden="true">
      <defs>
        <pattern id={diaper} width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="14" height="14" fill="#25466e" />
          <path d="M0 7h14M7 0v14" stroke="#36598a" strokeWidth="1" />
          <circle cx="7" cy="7" r="1.3" fill="#e6c867" />
        </pattern>
        <pattern id={scales} width="7" height="6" patternUnits="userSpaceOnUse">
          <rect width="7" height="6" fill="#b3301f" />
          <path d="M0 6a3.5 3.5 0 017 0" fill="none" stroke="#5a140b" strokeWidth=".9" />
        </pattern>
      </defs>
      <path
        d="M150 8c32 0 44 18 44 30 24-6 98-6 98 69s-74 75-98 69c0 12-12 30-44 30s-44-18-44-30c-24 6-98 6-98-69s74-75 98-69c0-12 12-30 44-30z"
        fill={`url(#${diaper})`}
        stroke="#b8892b"
        strokeWidth="4"
      />
      <ellipse cx="150" cy="110" rx="118" ry="70" fill="#efe0bd" stroke="#2b1d12" strokeWidth="1.5" />

      {/* the cave mouth / pool beneath Vortigern's tower */}
      <path d="M62 150c30-10 146-10 176 0 6 10-4 22-30 26H92c-26-4-36-16-30-26z" fill="#6f8ca8" stroke="#2b1d12" strokeWidth="1.4" />
      <path d="M90 160c12-3 24 3 36 0s24 3 36 0 24 3 36 0" fill="none" stroke="#2b1d12" strokeWidth="1" />
      {/* tower */}
      <g stroke="#2b1d12" strokeWidth="1.4" fill="#cdb98a">
        <path d="M206 64h22v86h-22z" />
        <path d="M202 56h30v10h-30z" />
        <path d="M202 56v-6h5v6m5 0v-6h5v6m5 0v-6h5v6m5 0v-6h0" fill="none" />
        <path d="M214 86h6v10h-6zM214 116h6v10h-6z" fill="#2b1d12" />
        <path d="M206 92l-4 6M228 122l4 6M210 140l6-8" fill="none" stroke="#8e2318" />
      </g>

      {/* dragon, rampant, facing left */}
      <g stroke="#2b1d12" strokeWidth="1.6" strokeLinejoin="round">
        {/* wing (bat-membrane, ribbed) */}
        <path d="M140 96c-4-30 10-52 40-62-4 10 2 14 10 12-6 8 0 14 8 12-8 10-4 18 4 20-16 6-36 14-62 18z" fill="#d6a640" />
        <path d="M144 94l36-58M148 92l42-44M152 90l46-28" fill="none" strokeWidth="1" />
        {/* coiled tail */}
        <path d="M160 132c20 4 40-2 44-14 4-12-8-20-16-14-6 5-2 12 4 10" fill="none" stroke="#5a140b" strokeWidth="7" strokeLinecap="round" />
        <path d="M160 132c20 4 40-2 44-14 4-12-8-20-16-14-6 5-2 12 4 10" fill="none" stroke="#b3301f" strokeWidth="4.5" strokeLinecap="round" />
        <path d="M190 112l8-4-2 8z" fill="#b3301f" />
        {/* body */}
        <path d="M118 100c12-12 34-14 44-4 8 10 6 30-4 38-14 8-32 6-42-4-6-10-6-22 2-30z" fill={`url(#${scales})`} />
        <path d="M124 108c6 10 6 18 0 26" fill="none" stroke="#e6c867" strokeWidth="3" />
        {/* legs and claws */}
        <path d="M128 132l-6 16-8 2 2 3h12l4-18zM150 134l2 14-6 3 2 2h12l-2-19z" fill="#b3301f" />
        <path d="M112 104l-14 6-4 8 4 1 6-6 10-2z" fill="#b3301f" />
        {/* neck and head */}
        <path d="M122 100c-6-10-6-22 2-32 6-8 0-14-8-14l-4 6c4 0 6 4 2 8-8 12-8 26-2 36z" fill={`url(#${scales})`} />
        <path d="M116 54c-8-6-22-8-32-2l2 4 10 1-8 3 4 3c8 2 18 0 26-3z" fill={`url(#${scales})`} />
        <path d="M112 50l6-10 2 10zM104 50l2-9 4 8z" fill="#e6c867" />
        <circle cx="106" cy="54" r="1.8" fill="#e6c867" />
      </g>
      {/* fire */}
      <g fill="#d6542a" stroke="#2b1d12" strokeWidth="1">
        <path d="M84 58c-10-2-18 4-24 2 6 4 4 8 10 8-8 2-10 8-16 8 8 2 14 2 20-2 0 4-4 6-6 10 8-2 14-8 16-16z" />
        <path d="M76 62c-4 0-8 2-12 2 4 2 6 3 8 2z" fill="#e6c867" stroke="none" />
      </g>
      {/* ring of tiny flames */}
      <g fill="#8e2318">
        {[
          [146, 40], [196, 46], [246, 84], [248, 126], [44, 128], [44, 88], [94, 46],
        ].map(([x, y]) => (
          <use key={`${x}-${y}`} href="#gq-flame" width="9" height="9" x={x} y={y} />
        ))}

      </g>
    </svg>
  )
}
