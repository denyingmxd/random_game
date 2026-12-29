const symbols = {
  eye: '<path d="M1 12Q12 -3 23 12Q12 27 1 12Z" fill="white"/><circle cx="12" cy="12" r="6.2" fill="#3cdffb"/><circle cx="12" cy="12" r="3" stroke="none" fill="currentColor"/><circle cx="13.5" cy="10.5" r="1.2" stroke="none" fill="white"/>',
  pilot:
    '<path fill="#ffba2c" d="M4 22Q4 13 12 13Q20 13 20 22Z"/><path fill="#3dd4fa" d="M4 9L3 2L9 5Q12 4 15 5L21 2L20 9Q23 17 12 17Q1 17 4 9Z"/><rect x="5.5" y="8" width="13" height="7" rx="3" fill="currentColor" stroke="none"/><path d="M9 11V12M15 11V12" stroke="#8ffff3"/>',
  camera:
    '<path d="M5 6H8L10 3H15L17 6H21Q23 6 23 8V18Q23 20 21 20H3Q1 20 1 18V8Q1 6 3 6Z"/><circle cx="12" cy="13" r="4"/>',
  wave: '<path d="M2 5H15M6 9H18M2 13H11M2 19Q6 15 10 19T18 19Q20 17 22 18" stroke-width="3"/><path d="M14 13L22 9L17 3" stroke-width="3"/>',
  rapid:
    '<path d="M4 16L10 6M10 18L16 8M17 17L22 9" stroke-width="3.7"/><path d="M2 20L2.7 18.6M7 22L7.7 20.6M14 21L14.7 19.6" stroke-width="2.3"/>',
  map: '<path d="M2 5L8 2L16 5L22 2V19L16 22L8 19L2 22Z" fill="#4de5db" stroke="currentColor" stroke-width="2"/><path d="M8 3V18M16 6V21" stroke-width="1.6"/><path d="M15 1C10 1 8 7 15 13C22 7 20 1 15 1Z" fill="#ff5c63" stroke-width="1.6"/><circle cx="15" cy="5.5" r="1.65" fill="white" stroke="none"/>',
  change: '<path stroke-width="3.2" d="M3 8H20L16 4M21 16H4L8 20"/>',
  play: '<path d="M6 4Q6 1 9 2L23 10Q26 12 23 14L9 22Q6 23 6 20Z" stroke="none" fill="currentColor"/>',
  cup: '<path fill="#ffb116" d="M5 4H1C1 10 3 12 8 12M19 4H23C23 10 21 12 16 12"/><path fill="#ffdf29" d="M5 2H19Q19 12 13 14V18L18 20V22H6V20L11 18V14Q5 12 5 2Z"/><path d="M8 5L9 9" stroke="#fff8ac" stroke-width="2"/>',
  pad: '<path d="M6 5H18Q21 5 22 11L23 17Q23 23 17 18L15 16H9L7 18Q1 23 1 17L2 11Q3 5 6 5Z" fill="#4cdaff" stroke-width="2"/><path d="M5 11H10M7.5 8.5V13.5"/><circle cx="15" cy="12.3" r="1.6" fill="#ff3470" stroke="none"/><circle cx="18.4" cy="9.4" r="1.7" fill="#fff22f" stroke="none"/>',
  gun: '<g transform="rotate(-14 12 12)"><path fill="#ff9053" d="M8 12L5 20H10L13 12"/><path fill="#32d3ff" d="M6 6H20V14H4Q1 14 1 10T6 6Z"/><rect x="18" y="5" width="5" height="10" rx="1.2" fill="#ffbe24"/><path d="M8 6V3H14V6" fill="#ff5c65"/><path d="M4 10H8" stroke="white"/></g>',
  sound:
    '<path fill="currentColor" d="M2 9H6L12 4V20L6 15H2Z"/><path d="M16 8Q20 12 16 16M19 4Q26 12 19 20"/>',
  mute: '<path fill="currentColor" d="M2 9H6L12 4V20L6 15H2Z"/><path d="M16 9L22 15M16 15L22 9" stroke="#ff3d57"/>',
  gear: '<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M10 1H14L15 4L17 5L20 4L22.5 8L20.4 10V14L22.5 16L20 20L17 19L15 20L14 23H10L9 20L7 19L4 20L1.5 16L3.6 14V10L1.5 8L4 4L7 5L9 4ZM8 12A4 4 0 1 0 16 12A4 4 0 1 0 8 12Z"/>',
  full: '<path stroke-width="3" d="M3 9V4Q3 3 4 3H9M15 3H20Q21 3 21 4V9M21 15V20Q21 21 20 21H15M9 21H4Q3 21 3 20V15"/>',
  small: '<path stroke-width="3" d="M9 3V9H3M15 3V9H21M3 15H9V21M21 15H15V21"/>',
  cross: '<circle cx="12" cy="12" r="8"/><path d="M12 1V7M12 17V23M1 12H7M17 12H23"/>',
  up: '<path d="M12 21V4M4 12L12 4L20 12" stroke-width="3.2"/>',
  dash: '<path stroke-width="4" d="M5 5L11 12L5 19M14 5L20 12L14 19"/>',
  ice: '<path d="M12 1V23M2 6L22 18M22 6L2 18" stroke-width="2.9" stroke="#0879bc"/><path d="M9 3L12 6L15 3M9 21L12 18L15 21M2 10L6 9L5 5M19 19L18 15L22 14M2 14L6 15L5 19M19 5L18 9L22 10" stroke="#0879bc"/><circle cx="12" cy="12" r="3" fill="#92fbff"/>',
  drone:
    '<path d="M1 6H8M16 6H23M4 6L7 12M20 6L17 12" stroke-width="2.2"/><rect x="3" y="9" width="18" height="11" rx="5" fill="white"/><rect x="5.5" y="11.5" width="13" height="6" rx="3" fill="currentColor"/><path d="M9 14V15M15 14V15" stroke="#6cfffa"/>',
  bolt: '<path d="M13 1L3 14H11L10 23L21 9H13Z" fill="#ffe031"/>',
  reload: '<path d="M20 12A8 8 0 1 1 16 5M16 2V7H21" stroke-width="3"/>',
  pause: '<path d="M8 5V19M16 5V19" stroke-width="5"/>',
  rotate: '<rect x="3" y="6" width="18" height="12" rx="3"/><path d="M6 2H16L14 0M18 22H8L10 24"/>',
  close: '<path d="M5 5L19 19M5 19L19 5" stroke-width="4"/>',
  check: '<path d="M3 12L9 18L21 5" stroke-width="4"/>',
  home: '<path d="M2 11L12 3L22 11M5 11V21H19V11M10 20V15H14V20" stroke-width="2.8"/>',
  heart:
    '<path d="M12 21C-8 8 6 -2 12 6C18 -2 32 8 12 21Z" fill="#ff4561"/><path d="M5 10Q5 7 8 7" stroke="white"/>',
  star: '<path fill="#ffda2a" d="M12 1L15.5 8L23 9L17.5 14.5L19 22L12 18L5 22L6.5 14.5L1 9L8.5 8Z"/>',
  drop: '<path fill="#22dcfb" d="M12 1C10 6 4 10 4 15A8 8 0 1 0 20 15C20 10 14 6 12 1Z"/><path d="M8 16L9 13" stroke="white"/>',
  shield:
    '<path fill="#40e3c6" d="M2 5L12 1L22 5Q21 18 12 23Q3 18 2 5Z"/><path d="M8 12L11 15L16 9" stroke="white"/>',
  left: '<path d="M15 4L7 12L15 20" stroke-width="4"/>',
  lock: '<path d="M6 10V7a6 6 0 0112 0v3"/><rect x="4" y="10" width="16" height="12" rx="3" fill="currentColor"/><path d="M12 15v3" stroke="white" stroke-width="3"/>',
  right: '<path d="M9 4L17 12L9 20" stroke-width="4"/>',
}
export const icon = (k) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  symbols[k] +
  '</svg>'
export function icons(el = document) {
  for (const i of el.querySelectorAll('[data-icon]')) i.innerHTML = icon(i.dataset.icon)
}
