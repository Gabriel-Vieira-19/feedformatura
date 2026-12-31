// Ícones de traço simples. Todos herdam a cor do texto (currentColor).
const svg = inner => `<svg viewBox="0 0 24 24" aria-hidden="true">${inner}</svg>`;

export const icons = {
  feed: svg(`<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/>`),
  user: svg(`<circle cx="12" cy="8" r="3.6"/><path d="M5 20c.8-4 3.2-6 7-6s6.2 2 7 6"/>`),
  cap: svg(`<path d="M12 4 2 9l10 5 10-5-10-5Z" fill="currentColor"/><path d="M6 11.6V16c0 1.5 2.7 3 6 3s6-1.5 6-3v-4.4l-6 3-6-3Z" fill="currentColor"/><path d="M21 10v6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`),
  heart: svg(`<path d="M20.8 5.8a5 5 0 0 0-7.1 0L12 7.5l-1.7-1.7a5 5 0 0 0-7.1 7.1L12 21l8.8-8.1a5 5 0 0 0 0-7.1Z"/>`),
  download: svg(`<path d="M12 3v12m0 0 4-4m-4 4-4-4"/><path d="M5 20h14"/>`),
  close: svg(`<path d="M6 6l12 12M18 6 6 18"/>`),
  bolt: svg(`<path d="M13.2 2.8 5.4 13.4h5.5l-.9 7.8 8.2-11h-5.6l.6-7.4Z"/>`),
  refresh: svg(`<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v4.5h-4.5"/>`),
  flip: svg(`<path d="M20 11a8 8 0 0 0-14.5-3.5M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.5 3.5M20 20v-4h-4"/>`),
  collage: svg(`<rect x="3" y="3" width="18" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/>`),
  pencil: svg(`<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/>`),
  palette: svg(`<circle cx="8" cy="9" r="5"/><circle cx="16" cy="9" r="5"/><circle cx="12" cy="15" r="5"/>`),
  sparkle: svg(`<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z"/>`),
  camera: svg(`<path d="M4 8h3l1.6-2.4h6.8L17 8h3v11H4V8Z"/><circle cx="12" cy="13.5" r="3.6"/>`),
  help: svg(`<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 0 1 4.9.7c0 1.6-2.5 2-2.5 3.6" stroke-linecap="round"/><circle cx="12" cy="17.3" r="1.1" fill="currentColor" stroke="none"/>`),
  share: svg(`<path d="M12 15V3m0 0L8 7m4-4 4 4"/><path d="M5 12v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>`),
  video: svg(`<rect x="3" y="6" width="13" height="12" rx="3"/><path d="m16 10.5 5-3v9l-5-3"/>`),
  soundOn: svg(`<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>`),
  soundOff: svg(`<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Z"/><path d="m16 9.5 5 5m0-5-5 5"/>`),
  loop: svg(`<path d="m17 2 4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="m7 22-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>`),
  none: svg(`<circle cx="12" cy="12" r="7.5"/><path d="M6.7 17.3 17.3 6.7"/>`),
};
