// Technology: React & Inline SVG Brand Logo Component
export function BrandLogo({ size = 34, showText = true }) {
  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: "0.6rem" }}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="vbHeartGrad" x1="4" y1="6" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#097E88" />
            <stop offset="100%" stopColor="#14C0B3" />
          </linearGradient>
        </defs>
        <path
          d="M20 35.5C20 35.5 5 26.2 5 14.8C5 9.8 8.9 6 13.7 6C16.5 6 18.8 7.3 20 9.4C21.2 7.3 23.5 6 26.3 6C31.1 6 35 9.8 35 14.8C35 26.2 20 35.5 20 35.5Z"
          fill="url(#vbHeartGrad)"
        />
        <path
          d="M9.5 19.5H14L16.5 14L19.8 25L22.8 16.5L25.2 19.5H30.5"
          stroke="#FFFFFF"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {showText && (
        <span
          style={{
            fontFamily: 'var(--font-jakarta), "Plus Jakarta Sans", sans-serif',
            fontWeight: 800,
            fontSize: size > 30 ? "1.38rem" : "1.12rem",
            color: "#0C2454",
            letterSpacing: "-0.02em",
          }}
        >
          VitaBridge
        </span>
      )}
    </div>
  );
}
