export default function Logo({ size = 30 }) {
  return (
    <div className="logo">
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none">
        <defs>
          <linearGradient id="logoGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#7c5cff" />
            <stop offset="100%" stopColor="#22d3ee" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="url(#logoGrad)" />
        <path
          d="M16 24c0-4.4 3.6-8 8-8h16c4.4 0 8 3.6 8 8v10c0 4.4-3.6 8-8 8H28l-8 7v-7c-2.2 0-4-1.8-4-4V24z"
          fill="white"
          opacity="0.95"
        />
        <circle cx="26" cy="29" r="2.4" fill="#7c5cff" />
        <circle cx="34" cy="29" r="2.4" fill="#7c5cff" />
        <circle cx="42" cy="29" r="2.4" fill="#7c5cff" />
      </svg>
      <span className="logo-text">Whisper</span>
    </div>
  );
}
