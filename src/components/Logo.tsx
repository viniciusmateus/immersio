/** Immersio's mark: a speech bubble with an eye in it — learn by seeing, hearing and speaking. Same drawing as public/icon.svg. */
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg className="logo-mark" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="#1f3a34" />
      <path d="M17 15h30a8 8 0 0 1 8 8v15a8 8 0 0 1-8 8H31l-10 8v-8h-4a8 8 0 0 1-8-8V23a8 8 0 0 1 8-8z" fill="#f2c14e" />
      <path d="M18 30.5Q32 19 46 30.5Q32 42 18 30.5z" fill="#1f3a34" />
      <circle cx="32" cy="30.5" r="5.2" fill="#f2c14e" />
      <circle cx="32" cy="30.5" r="2.3" fill="#1f3a34" />
    </svg>
  );
}

export default function Logo() {
  return (
    <div className="brand">
      <LogoMark />
      Immersio
    </div>
  );
}
