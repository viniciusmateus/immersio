const ITEMS = [
  { id: 'units', href: '#/units', label: 'Unidades', icon: <path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" /> },
  { id: 'lesson', href: '#/', label: 'Lição', icon: <path d="M12 6.5C10 5 7 4.5 3 5v13c4-.5 7 0 9 1.5 2-1.5 5-2 9-1.5V5c-4-.5-7 0-9 1.5zM12 6.5v13" /> },
  { id: 'study', href: '#/study', label: 'Estudar', icon: <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4" /><path d="M12 12l6-6" /></> },
] as const;

export default function BottomNav({ active }: { active: (typeof ITEMS)[number]['id'] }) {
  return (
    <nav className="bnav" aria-label="Navegação">
      {ITEMS.map((it) => (
        <a key={it.id} href={it.href} className={it.id === active ? 'is-active' : ''} aria-current={it.id === active ? 'page' : undefined}>
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{it.icon}</svg>
          <span>{it.label}</span>
        </a>
      ))}
    </nav>
  );
}
