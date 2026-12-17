import type { LanguageId } from '../lib/languages';

/** Small SVG flags: emoji flags don't show on Windows (they render as two letters). */
const STRIPES: Partial<Record<LanguageId, { dir: 'v' | 'h'; colors: string[] }>> = {
  it: { dir: 'v', colors: ['#009246', '#fff', '#ce2b37'] },
  fr: { dir: 'v', colors: ['#0055a4', '#fff', '#ef4135'] },
  es: { dir: 'v', colors: ['#006847', '#fff', '#ce1126'] },
  de: { dir: 'h', colors: ['#000', '#dd0000', '#ffce00'] },
};

export default function Flag({ lang, size = 24 }: { lang: LanguageId; size?: number }) {
  const s = STRIPES[lang];
  return (
    <svg className="flag" width={size} height={(size * 2) / 3} viewBox="0 0 30 20" aria-hidden>
      {s
        ? s.colors.map((c, i) =>
            s.dir === 'v' ? <rect key={i} x={i * 10} width="10" height="20" fill={c} /> : <rect key={i} y={(i * 20) / 3} width="30" height={20 / 3 + 0.1} fill={c} />,
          )
        : [...Array(7)].map((_, i) => <rect key={i} y={(i * 20) / 6.5} width="30" height={20 / 13} fill="#b22234" />).concat(
            <rect key="c" width="13" height={(20 / 13) * 7} fill="#3c3b6e" />,
          )}
      {lang === 'es' && <circle cx="15" cy="10" r="2.6" fill="#8c6a2f" />}
    </svg>
  );
}
