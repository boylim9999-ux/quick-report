// SVG icons (no emoji, no external files)
const s = (body, o = {}) =>
  `<svg width="${o.size || 24}" height="${o.size || 24}" viewBox="0 0 24 24" aria-hidden="true" ${o.attrs || 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"'}>${body}</svg>`;

export const icon = {
  menu: s('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  bell: s('<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/>'),
  locate: s('<circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2" fill="currentColor"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>', { size: 22 }),
  pin: s('<path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/>', { size: 22, attrs: 'fill="currentColor"' }),
  chevron: s('<path d="M9 6l6 6-6 6"/>', { size: 18 }),
  camera: s('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>', { size: 28 }),
  send: s('<path d="M22 2L2 10l8 3 3 8z"/>', { size: 20, attrs: 'fill="currentColor"' }),
  sparkle: s('<path d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z"/>', { size: 14, attrs: 'fill="currentColor"' }),
  home: s('<path d="M3 11l9-8 9 8M6 9.5V20h4v-6h4v6h4V9.5"/>'),
  reports: s('<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M8 10h8M8 14h8M8 18h5"/>'),
  map: s('<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>'),
  user: s('<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>'),
};

// ໄອຄອນປະເພດບັນຫາ / category icons (colour)
export const catIcon = {
  road: s('<path d="M8 3h8l5 18H3z" fill="#5A6678"/><path d="M12 6v3M12 12v3M12 18v2" stroke="#F2C94C" stroke-width="1.6"/>', { size: 30, attrs: '' }),
  traffic_light: s('<rect x="7" y="2" width="10" height="20" rx="3" fill="#2B3340"/><circle cx="12" cy="7" r="2" fill="#E5383B"/><circle cx="12" cy="12" r="2" fill="#F2C94C"/><circle cx="12" cy="17" r="2" fill="#2DB463"/>', { size: 30, attrs: '' }),
  water_leak: s('<path d="M12 2s7 8 7 13a7 7 0 0 1-14 0c0-5 7-13 7-13z" fill="#2F9BEA"/>', { size: 30, attrs: '' }),
  drain: s('<ellipse cx="12" cy="13" rx="10" ry="5" fill="#2B3340"/><ellipse cx="12" cy="11" rx="10" ry="5" fill="#5A6678"/><path d="M6 11h12M8 9h8M8 13h8" stroke="#2B3340"/>', { size: 30, attrs: '' }),
  garbage: s('<path d="M4 6h16M9 6V4h6v2M6 6l1 15h10l1-15M10 10v8M14 10v8" stroke="#5A6678" stroke-width="1.8" fill="none" stroke-linecap="round"/>', { size: 30, attrs: '' }),
  streetlight: s('<path d="M8 22V8a4 4 0 0 1 4-4h5" stroke="#5A6678" stroke-width="2" fill="none"/><path d="M14 4h6l-1 3h-4z" fill="#F2C94C"/>', { size: 30, attrs: '' }),
  flood: s('<path d="M2 15c2.5 2 5 2 7.5 0s5-2 7.5 0 3.5 1.5 5 1M2 20c2.5 2 5 2 7.5 0s5-2 7.5 0 3.5 1.5 5 1" stroke="#2F9BEA" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M6 12V7l6-4 6 4v5" stroke="#5A6678" stroke-width="1.8" fill="none"/>', { size: 30, attrs: '' }),
  other: s('<circle cx="12" cy="12" r="9" stroke="#5A6678" stroke-width="1.8" fill="none"/><circle cx="8" cy="12" r="1.3" fill="#5A6678"/><circle cx="12" cy="12" r="1.3" fill="#5A6678"/><circle cx="16" cy="12" r="1.3" fill="#5A6678"/>', { size: 30, attrs: '' }),
};
