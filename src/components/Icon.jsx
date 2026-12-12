// Interface icons: one hand-drawn line set (24 x 24, 1.75 stroke, round caps) so every glyph in the app
// shares the same pen. Decorative by default; pass `label` when the icon is the only content.
const P = {
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  check: 'M4.5 12.5l4.5 4.5L19.5 6.5',
  close: 'M6 6l12 12M18 6L6 18',
  'chevron-left': 'M15 5l-7 7 7 7',
  'chevron-right': 'M9 5l7 7-7 7',
  'arrow-up': 'M12 19V5M6 11l6-6 6 6',
  'arrow-down': 'M12 5v14M6 13l6 6 6-6',
  'arrow-left': 'M19 12H5M11 6l-6 6 6 6',
  'arrow-right': 'M5 12h14M13 6l6 6-6 6',
  warn: 'M12 3.5L2.8 19.5h18.4L12 3.5zM12 10v4.2M12 17h.01',
  avoid: 'M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 1 0 0-17zM6 6l12 12',
  shade: 'M7 18.5h10.5a4 4 0 0 0 .4-8 5.5 5.5 0 0 0-10.6 1.2A3.5 3.5 0 0 0 7 18.5z',
  sun: 'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4',
  rotate: 'M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4.5v4h-4',
  frost: 'M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5',
  tip: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z',
  sprout: 'M12 21v-9M12 12C12 7 8.5 4.5 4 4.5c0 4.5 3 7.5 8 7.5zM12 14c0-4 3-6.5 7.5-6.5 0 4-3 6.5-7.5 6.5z',
  packet: 'M6 3h12v18H6zM6 7h12M9.5 13.5c0-1.8 1.1-3 2.5-3s2.5 1.2 2.5 3-1.1 3-2.5 3-2.5-1.2-2.5-3zM12 10.5v-1.5',
  calendar: 'M4 6h16v14H4zM4 10h16M8 3.5v4M16 3.5v4M8 14h2M14 14h2M8 17h2',
  bed: 'M3 7h18v10H3zM3 12h18M9 7v10M15 7v10M2 17.5h20',
  basket: 'M3.5 10h17l-1.8 9.5H5.3L3.5 10zM8 10l3-6M16 10l-3-6M9 13.5v3M12 13.5v3M15 13.5v3',
  list: 'M9 6h11M9 12h11M9 18h11M4 5.2h1.6v1.6H4zM4 11.2h1.6v1.6H4zM4 17.2h1.6v1.6H4z',
  book: 'M5 4.5h9.5a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3V4.5zM5 17a3 3 0 0 1 3-3h9.5',
  box: 'M3.5 7.5L12 3l8.5 4.5v9L12 21l-8.5-4.5v-9zM3.5 7.5L12 12l8.5-4.5M12 12v9',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  download: 'M12 4v11M7 10.5l5 5 5-5M5 20h14',
  print: 'M7 9V3.5h10V9M7 17H4.5V9h15v8H17M7 14h10v6.5H7z',
  trash: 'M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5',
  undo: 'M9 14L4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  pencil: 'M4 20l1-4.5L15.5 5a2.1 2.1 0 0 1 3 3L8 18.5 4 20zM13.5 7l3 3',
  stake: 'M8 3h8v12l-4 6-4-6V3zM8 8h8',
  location: 'M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11zM12 7.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5z'
};

export const ICON_NAMES = Object.keys(P);

export default function Icon({ name, size, label, className = '' }) {
  const d = P[name] || P.sprout;
  const dims = size ? { width: size, height: size } : {};
  return (
    <svg
      className={`icon ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={name === 'more' ? 3.2 : 1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={label ? undefined : 'true'}
      role={label ? 'img' : undefined}
      aria-label={label}
      focusable="false"
      {...dims}
    >
      <path d={d} />
    </svg>
  );
}
