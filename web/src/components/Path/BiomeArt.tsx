import type { ReactNode } from 'react'

/**
 * Small flat scenes in an illuminated-manuscript style: muted vellum-friendly colours with thin ink outlines.
 * Each is drawn on a 76 x 84 canvas, the size of one half of a path tile.
 */
const INK = '#2b1d12'
const line = { stroke: INK, strokeWidth: 0.8, strokeLinejoin: 'round' as const }

const ART: Record<string, ReactNode> = {
  end: (
    <>
      <rect width="76" height="84" fill="#f3dfae" />
      <circle cx="38" cy="30" r="20" fill="#f7e8b5" /><circle cx="38" cy="30" r="12" fill="#f2c85a" opacity=".6" />
      <path d="M0 62 Q38 54 76 62 V84 H0Z" fill="#8fb05a" {...line} />
      <g {...line}>
        <path d="M14 66V34h10v-5h4v5h4v-5h4v5h4v-5h4v5h10v32z" fill="#b8b0a0" />
        <path d="M10 66V30h8v-6h3v6h3v-6h3v6h3v-6h3v6h8v36z" fill="#9c9484" transform="translate(40 4)" />
        <path d="M30 66V48a8 8 0 0116 0v18z" fill="#4a2f18" />
      </g>
      <path d="M32 66V52M36 66V46M40 66V46M44 66V52M30 56h16" stroke="#b8892b" strokeWidth="1" />
      <path d="M22 42h4v7h-4z M52 42h4v7h-4z" fill="#2b1d12" />
      <path d="M38 29V10" stroke={INK} strokeWidth="1.4" />
      <path d="M38 10l14 4-14 5z" fill="#b3301f" {...line} />
      <path d="M44 14.5l3-1 -1 2.5z" fill="#e6c867" />
      <path d="M26 84l8-18h8l8 18z" fill="#d9b878" {...line} />
    </>
  ),
  start: (
    <>
      <rect width="76" height="84" fill="#dcebf2" />
      <circle cx="14" cy="14" r="7" fill="#f2d36b" {...line} />
      <path d="M44 16q4-5 9-2q4-4 9 1q5 0 4 5H42q-2-2 2-4z" fill="#fbfdfe" {...line} />
      <path d="M0 50 Q38 42 76 50 V84 H0Z" fill="#8fb05a" {...line} />
      <path d="M0 64 Q38 56 76 64 V84 H0Z" fill="#7da653" />
      <path d="M36 52c-4-5 3-9-1-14s4-9 0-14c4 3 10 6 6 12s3 9-1 16z" fill="#b9bcc2" opacity=".8" />
      <path d="M40 34c-5-5 3-9 0-14s5-8 2-13c5 3 11 7 6 12s2 9-2 15z" fill="#cfd2d6" opacity=".75" />
      <path d="M42 18c-4-4 2-7 0-11 4 2 8 5 5 9z" fill="#e1e3e6" opacity=".7" />
      <path d="M38 50c-6 6-9 11-9 17a9 9 0 0018 0c0-4-2-6-4-8-1 2-2 4-4 4 1-5 0-9-1-13z" fill="#d9531e" {...line} />
      <path d="M38 58c-3 3-5 6-5 9a5 5 0 0010 0c0-2-1-4-2-5-1 1-1 2-3 2z" fill="#f2a03a" />
      <path d="M38 64c-1 2-2 3-2 4a2 2 0 004 0c0-1-1-2-2-4z" fill="#f7e08a" />
      <g {...line}><path d="M18 74l38-8 2 4-38 8z" fill="#7a4a22" /><path d="M20 68l2-4 36 8-2 4z" fill="#8a5a2c" /></g>
      <g fill="#8b929c" {...line}><ellipse cx="16" cy="76" rx="4" ry="2.6" /><ellipse cx="27" cy="80" rx="4" ry="2.4" /><ellipse cx="50" cy="80" rx="4" ry="2.4" /><ellipse cx="62" cy="75" rx="4" ry="2.6" /></g>
    </>
  ),
  road: (
    <>
      <rect width="76" height="84" fill="#f1e3bd" />
      <path d="M0 40 Q20 28 40 38 T76 34 V84 H0Z" fill="#9fb26a" {...line} />
      <path d="M0 40 Q18 34 30 40 Q10 44 0 48Z" fill="#7d9a52" />
      <path d="M33 38 H43 L62 84 H14Z" fill="#d9b878" {...line} />
      <path d="M38 44v5M38 56v6M37 70v8" stroke="#8a6a35" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M66 36v-9" stroke={INK} strokeWidth="1.5" /><circle cx="66" cy="23" r="7" fill="#5f8a3f" {...line} />
      <path d="M8 38V30" stroke={INK} strokeWidth="1.2" /><circle cx="8" cy="27" r="5" fill="#6f9a4a" {...line} />
    </>
  ),
  plains: (
    <>
      <rect width="76" height="84" fill="#f4e6b8" />
      <circle cx="58" cy="20" r="9" fill="#e6c867" {...line} />
      <path d="M0 36 Q25 28 50 35 T76 33 V84 H0Z" fill="#d9bc5a" {...line} />
      <path d="M0 50 Q38 44 76 50M0 60 Q38 54 76 60M0 70 Q38 64 76 70M0 80 Q38 74 76 80" fill="none" stroke="#a8862b" strokeWidth="1.2" />
      <path d="M14 34v-8M14 26l-4-3M14 26l4-3" stroke={INK} strokeWidth="1" fill="none" />
      <path d="M0 36 Q16 33 30 36" fill="none" stroke="#8aa354" strokeWidth="3" />
    </>
  ),
  hills: (
    <>
      <rect width="76" height="84" fill="#e8ead0" />
      <path d="M-5 50 Q20 22 48 50Z" fill="#a9bd6e" {...line} />
      <path d="M30 56 Q56 18 90 56Z" fill="#8fab5a" {...line} />
      <path d="M-10 84 Q20 46 50 84Z" fill="#6f9a4a" {...line} />
      <path d="M56 84 Q74 60 90 84Z" fill="#7da653" {...line} />
      <path d="M57 38h8v-8h-2v-2h-1v2h-2v-2h-1v2h-2z" fill="#d8d2bf" {...line} />
      <path d="M60 38v-4h2v4" fill="#6b5a3a" />
    </>
  ),
  forest: (
    <>
      <rect width="76" height="84" fill="#dfe3c4" />
      <g {...line}>
        <path d="M12 58l9-26 9 26z M18 66l9-26 9 26z" fill="#4f7a3c" transform="translate(-6 -6)" />
        <path d="M44 52l10-30 10 30z M50 60l10-30 10 30z" fill="#3f6a33" transform="translate(-2 -4)" />
        <path d="M24 78l12-34 12 34z M34 84l12-34 12 34z" fill="#2f5a2a" transform="translate(-14 0)" />
      </g>
      <path d="M0 78 H76 V84 H0Z" fill="#5a3f22" />
      <g stroke={INK} strokeWidth="1.4"><path d="M16 78v6M38 78v6M60 78v6" /></g>
    </>
  ),
  coast: (
    <>
      <rect width="76" height="84" fill="#eaf0e4" />
      <path d="M0 40H76V84H0Z" fill="#6aa0c8" />
      <path d="M0 50q6-4 12 0t12 0t12 0t12 0t12 0t12 0M0 62q6-4 12 0t12 0t12 0t12 0t12 0t12 0M0 74q6-4 12 0t12 0t12 0t12 0t12 0t12 0" fill="none" stroke="#e8f2f8" strokeWidth="1.3" />
      <path d="M0 40 H76 V30 L60 26 L40 34 L22 30 L0 36Z" fill="#c9b88a" {...line} />
      <path d="M0 62 Q20 54 34 84 H0Z" fill="#e0cf9c" {...line} />
      <path d="M52 46h14l-3 5H55z" fill="#7a4a22" {...line} />
      <path d="M59 46V30l8 14z" fill="#f7eed6" {...line} /><path d="M58 46V32l-7 12z" fill="#e8dcc0" {...line} />
    </>
  ),
  desert: (
    <>
      <rect width="76" height="84" fill="#f6e3b0" />
      <circle cx="20" cy="22" r="10" fill="#e8a23a" {...line} />
      <path d="M0 52 Q22 36 44 50 T76 46 V84 H0Z" fill="#e3b565" {...line} />
      <path d="M0 68 Q26 52 52 68 T90 62 V84 H0Z" fill="#d29a47" {...line} />
      <path d="M0 52 Q14 48 24 56" fill="none" stroke="#f3d28a" strokeWidth="1.4" />
      <g {...line}><path d="M58 50l10 0-5-12z" fill="#f2e6c8" /><path d="M63 50v-6" /></g>
      <path d="M44 62v-12M44 56h-5v-4M44 54h5v-4" stroke="#4f7a3c" strokeWidth="2.2" fill="none" strokeLinecap="round" />
    </>
  ),
  mountains: (
    <>
      <rect width="76" height="84" fill="#dfe4ea" />
      <path d="M-6 70 L20 24 L46 70Z" fill="#8b929c" {...line} />
      <path d="M26 74 L52 16 L80 74Z" fill="#6f7782" {...line} />
      <path d="M20 24l-7 12 4-2 3 4 3-4 4 2z" fill="#f7f9fb" {...line} />
      <path d="M52 16l-9 18 5-3 4 5 4-5 5 3z" fill="#f7f9fb" {...line} />
      <path d="M0 84V68Q20 60 40 70T76 66V84Z" fill="#5f6a55" {...line} />
      <path d="M58 70l4-8 4 8z M64 72l3-6 3 6z" fill="#3f5a38" />
    </>
  ),
  swamp: (
    <>
      <rect width="76" height="84" fill="#cfd7b0" />
      <path d="M0 36 H76 V84 H0Z" fill="#6f8350" />
      <ellipse cx="22" cy="62" rx="20" ry="7" fill="#4f6a4a" {...line} /><ellipse cx="56" cy="74" rx="18" ry="6" fill="#4f6a4a" {...line} />
      <path d="M14 58q4-1 8 0M50 72q4-1 8 0" stroke="#9db28a" strokeWidth="1" fill="none" />
      <path d="M60 52V22M60 32l-8-8M60 38l9-9M60 26l5-6" stroke={INK} strokeWidth="2" fill="none" strokeLinecap="round" />
      <g stroke="#3f5a2a" strokeWidth="1.3"><path d="M8 66v-14M12 66v-10M16 66v-16" /></g>
      <g fill="#7a4a22"><ellipse cx="8" cy="51" rx="1.6" ry="3" /><ellipse cx="16" cy="49" rx="1.6" ry="3" /></g>
      <circle cx="34" cy="30" r="1.5" fill="#e6d77a" /><circle cx="42" cy="38" r="1.2" fill="#e6d77a" />
    </>
  ),
  tundra: (
    <>
      <rect width="76" height="84" fill="#e3eef6" />
      <path d="M0 52 Q26 40 50 50 T76 46 V84 H0Z" fill="#f7fbfe" {...line} />
      <path d="M-2 84 Q30 62 76 76 V84Z" fill="#dfeaf2" {...line} />
      <path d="M12 52l6-22 6 22z M44 56l5-18 5 18z" fill="#c4dcec" {...line} />
      <path d="M12 52l3-12 3 4 2-3 4 11z" fill="#f7fbfe" />
      <g {...line}><path d="M60 62l6-12 6 12z" fill="#5f8a7a" /><path d="M62 70l4-8 4 8z" fill="#4f7a6a" /></g>
      <path d="M0 20q18-10 38-2t38-4" fill="none" stroke="#9ad6c4" strokeWidth="3" opacity=".7" />
    </>
  ),
  wasteland: (
    <>
      <rect width="76" height="84" fill="#c9c2b6" />
      <circle cx="56" cy="26" r="12" fill="#b3301f" opacity=".75" />
      <path d="M0 48 L14 36 L22 44 L30 30 L38 46 L52 40 L76 50 V84 H0Z" fill="#6e6862" {...line} />
      <path d="M0 62 H76 V84 H0Z" fill="#8a8277" {...line} />
      <path d="M8 70l12-3 6 6 14-4 10 5M30 78l8-4 10 3" fill="none" stroke="#3e3a35" strokeWidth="1.2" />
      <path d="M14 66V40M14 50l-7-8M14 46l7-9M14 56l-6-5" stroke={INK} strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M54 60V40h4v-4h4v4h4v20z" fill="#4a4540" {...line} />
    </>
  ),
}

/** The scene for a biome, drawn to fill whatever box it is placed in. Nothing is drawn for an unknown biome. */
export default function BiomeArt({ biomeKey }: { biomeKey: string }) {
  const art = ART[biomeKey]

  if (!art) return null

  return (
    <svg className="path-art" viewBox="0 0 76 84" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {art}
    </svg>
  )
}
