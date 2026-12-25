// Little drawings for the locker's hat tiles: a head in your suit colour, wearing it.
const head = (c, extra) => `<svg viewBox="0 0 60 70"><ellipse cx="30" cy="48" rx="20" ry="18" fill="${c}"/><rect x="15" y="41" width="30" height="14" rx="7" fill="#050d0a" stroke="#17181b" stroke-width="3"/><ellipse cx="25" cy="48" rx="2.2" ry="2.8" fill="#e8fff2"/><ellipse cx="35" cy="48" rx="2.2" ry="2.8" fill="#e8fff2"/>${extra}</svg>`;
export const HAT_ICONS = [
  (c) => head(c, '<path d="M36 31q1-9 4-15" stroke="#17181b" stroke-width="2.5" fill="none"/><circle cx="41" cy="13" r="5" fill="#ff7f9a"/>'),
  (c) => head(c, '<path d="M10 38c0-15 9-21 20-21s20 6 20 21z" fill="#e6c01c"/><path d="M6 38h48" stroke="#b89410" stroke-width="4" stroke-linecap="round"/>'),
  (c) => head(c, '<path d="M28 3h4l9 33H19z" fill="#d45a1c"/><path d="M24.500 16h11l2.200 8H22.300z" fill="#eae6da"/><path d="M12 37h36" stroke="#d45a1c" stroke-width="4"/>'),
  (c) => head(c, '<path d="M15 10h30l5 30H10z" fill="#8d9a98"/><path d="M13 22h34" stroke="#565f66" stroke-width="2"/>'),
  (c) => head(c, '<path d="M10 38c0-14 9-19 20-19s20 5 20 19z" fill="#5a4a3a"/><circle cx="30" cy="29" r="7" fill="#fff0c8" stroke="#d0772c" stroke-width="3"/>'),
  (c) => head(c, '<path d="M11 38c0-13 8-18 19-18v18z" fill="#d83a3a"/><path d="M49 38c0-13-8-18-19-18v18z" fill="#3a7ad8"/><path d="M30 20v-7" stroke="#98a2a6" stroke-width="2.5"/><path d="M16 12l28 2" stroke="#e8c832" stroke-width="5" stroke-linecap="round"/>'),
  (c) => head(c, '<path d="M17 6h26l-2 28H19z" fill="#232128"/><path d="M18.500 27h23" stroke="#9a2436" stroke-width="6"/><path d="M8 35h44" stroke="#1b1a20" stroke-width="5" stroke-linecap="round"/>'),
  (c) => head(c, '<path d="M12 36V16l9 9 9-14 9 14 9-9v20z" fill="#c9a227"/><circle cx="21" cy="31" r="2.500" fill="#c03048"/><circle cx="30" cy="31" r="2.500" fill="#3a9a5a"/><circle cx="39" cy="31" r="2.500" fill="#3a6ac8"/>'),
];
