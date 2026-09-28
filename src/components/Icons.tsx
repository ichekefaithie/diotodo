import type { SVGProps } from 'react'

export type IconName =
  | 'task' | 'note' | 'settings' | 'plus' | 'check' | 'chevron'
  | 'back' | 'close' | 'search' | 'sun' | 'moon' | 'list'
  | 'checklist' | 'link' | 'trash' | 'more'

interface IconProps extends SVGProps<SVGSVGElement> {
  name: IconName
  size?: number
}

export function Icon({ name, size = 24, ...props }: IconProps) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true as const,
    ...props,
  }

  switch (name) {
    case 'task': return <svg {...common}><path d="M4.5 4.5h15v15h-15z M8 9h8 M8 13h5" /></svg>
    case 'note': return <svg {...common}><path d="M7 3.5h8l3 3v14H7z M10 11h5 M10 15h5" /></svg>
    case 'settings': return <svg {...common}><path d="M12 3v2 M12 19v2 M3 12h2 M19 12h2 M5.6 5.6L7 7 M17 17l1.4 1.4 M18.4 5.6L17 7 M7 17l-1.4 1.4 M12 8.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 0 0 0-7z" /></svg>
    case 'plus': return <svg {...common}><path d="M12 5v14 M5 12h14" /></svg>
    case 'check': return <svg {...common}><path d="M5 12l4.5 4.5L19 7" /></svg>
    case 'chevron': return <svg {...common}><path d="M9 6l6 6-6 6" /></svg>
    case 'back': return <svg {...common}><path d="M14.5 5l-7 7 7 7" /></svg>
    case 'close': return <svg {...common}><path d="M6 6l12 12 M18 6L6 18" /></svg>
    case 'search': return <svg {...common}><path d="M11 18a7 7 0 1 0 0-14a7 7 0 0 0 0 14z M16 16l4 4" /></svg>
    case 'sun': return <svg {...common}><circle cx="12" cy="12" r="4" /><path d="M12 2v2 M12 20v2 M4.93 4.93l1.42 1.42 M17.65 17.65l1.42 1.42 M2 12h2 M20 12h2 M4.93 19.07l1.42-1.42 M17.65 6.35l1.42-1.42" /></svg>
    case 'moon': return <svg {...common}><path d="M20.2 16.1A8.5 8.5 0 0 1 7.9 3.8A8.5 8.5 0 1 0 20.2 16.1Z" /></svg>
    case 'list': return <svg {...common}><path d="M8 7h12 M8 12h12 M8 17h12 M3 7h.01 M3 12h.01 M3 17h.01" /></svg>
    case 'checklist': return <svg {...common}><path d="M3 7l1.5 1.5L7 5 M10 7h11 M3 16l1.5 1.5L7 14 M10 16h11" /></svg>
    case 'link': return <svg {...common}><path d="M10 13a5 5 0 0 0 7.2.4l2-2a5 5 0 0 0-7.1-7.1l-1.1 1.1 M14 11a5 5 0 0 0-7.2-.4l-2 2a5 5 0 0 0 7.1 7.1l1.1-1.1" /></svg>
    case 'trash': return <svg {...common}><path d="M4 7h16 M9 7V4h6v3 M7 7l1 13h8l1-13 M10 11v6 M14 11v6" /></svg>
    case 'more': return <svg {...common}><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></svg>
  }
}

export function DioMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="dio-mark">
      <rect x="1" y="1" width="30" height="30" rx="9" fill="var(--green)" />
      <path d="M10.5 8.5v15h5.2c4.7 0 7.6-3 7.6-7.5s-2.9-7.5-7.6-7.5h-5.2Z" fill="none" stroke="var(--green-ink)" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="23.8" cy="7.7" r="2.25" fill="var(--coral)" />
    </svg>
  )
}
