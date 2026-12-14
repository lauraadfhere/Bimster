
/* Authored vector devices — crisp geometry, not illustration. */

export function MonitorDevice({ className, reading = "128/82" }: { className?: string; reading?: string }) {
  return (
    <svg viewBox="0 0 120 150" className={className} aria-hidden="true">
      <rect x="30" y="8" width="60" height="134" rx="14" fill="#f4f6fb" stroke="#0a1c4d" strokeWidth="3" />
      <rect x="40" y="18" width="40" height="34" rx="5" fill="#0a1c4d" />
      <text x="60" y="33" textAnchor="middle" fill="#7df3c0" fontSize="11" fontFamily="inherit" fontWeight="700">
        {reading.split("/")[0]}
      </text>
      <text x="60" y="45" textAnchor="middle" fill="#8fb7ff" fontSize="8" fontFamily="inherit" fontWeight="600">
        {reading.split("/")[1]} · {72}
      </text>
      <circle cx="60" cy="72" r="13" fill="none" stroke="#0a1c4d" strokeWidth="3" />
      <path d="M54 72h4l2-5 3 10 3-8 2 3h4" fill="none" stroke="#0a1c4d" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="44" y="96" width="32" height="10" rx="5" fill="#0a1c4d" />
      <rect x="44" y="112" width="14" height="10" rx="5" fill="none" stroke="#0a1c4d" strokeWidth="3" />
      <rect x="62" y="112" width="14" height="10" rx="5" fill="none" stroke="#0a1c4d" strokeWidth="3" />
      <path d="M90 60c14 6 14 24 0 30" fill="none" stroke="#0a1c4d" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

export function HubDevice({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 140 120" className={className} aria-hidden="true">
      <rect x="20" y="58" width="100" height="42" rx="10" fill="#f4f6fb" stroke="#0a1c4d" strokeWidth="3" />
      <circle cx="40" cy="79" r="6" fill="#0a1c4d" />
      <circle cx="60" cy="79" r="6" fill="#22c58b" />
      <rect x="76" y="72" width="30" height="14" rx="3" fill="none" stroke="#0a1c4d" strokeWidth="3" />
      <path d="M55 44c8-8 22-8 30 0M50 32c11-11 29-11 40 0M60 54c5-5 15-5 20 0" fill="none" stroke="#0a1c4d" strokeWidth="4" strokeLinecap="round" />
    </svg>
  )
}

export function CuffDevice({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 140 130" className={className} aria-hidden="true">
      <rect x="26" y="18" width="70" height="94" rx="16" fill="#f4f6fb" stroke="#0a1c4d" strokeWidth="3" />
      <rect x="36" y="30" width="50" height="70" rx="10" fill="none" stroke="#0a1c4d" strokeWidth="3" strokeDasharray="6 5" />
      <path d="M96 50c20 0 20 34 4 40" fill="none" stroke="#0a1c4d" strokeWidth="3" strokeLinecap="round" />
      <circle cx="104" cy="96" r="10" fill="#f4f6fb" stroke="#0a1c4d" strokeWidth="3" />
      <path d="M100 96h3l1.5-4 3 8 2-5 1.5 1h3" fill="none" stroke="#0a1c4d" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}
