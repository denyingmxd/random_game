const paths = {
  metro:'<rect x="4" y="2" width="16" height="17" rx="4"/><path d="M4 12h16M7 6h10M8 15h1m6 0h1m-8 4-3 3m11-3 3 3M8 21h8"/>',
  bus: '<rect x="5" y="2" width="14" height="18" rx="3"/><path d="M5 8h14M5 14h14M8 17h1m6 0h1M7 20v2m10-2v2M2 9v4m20-4v4M12 8v6"/>',
  rain: '<path d="M6 14a4 4 0 01-.2-8 6 6 0 0111.4.3 3.9 3.9 0 01.8 7.7M7 16l-1.5 4m6.5-5l-2 6m7-5l-1.5 4"/>',
  bike: '<circle cx="5.2" cy="16" r="4"/><circle cx="18.8" cy="16" r="4"/><path d="M5.2 16L9 8.4 12 16H5.2M12 16l4.3-7.6H9L8.1 6h-2M19 16L15.3 5H18m-8.6 1h-2"/>',
  walk: '<circle cx="14" cy="4" r="2"/><path d="M5 13l2-4 5-1 3 5 4 1M12 9l-2 6 5 2 1 5M11 14l-3 5-4 2"/>',
  car: '<path d="M3 11l2.5-6h13L21 11v7H3zM3 11h18M7 14.5h1m8 0h1M5 18v2m14-2v2M2 9h2m16 0h2"/>',
  ship: '<path d="M4 17l-2-6 10-3 10 3-2 6M6 9V5h12v4M12 5V2m0 6v9M2 20q2.5 2 5 0t5 0 5 0 5 0"/>',
  heli: '<path d="M4 4h17M13 4v4M2 8l1 5h6l3 3h8q3 0 1-4l-4-4h-6l-2 3H3m11-3v5h7M9 20h11l2-1m-8-3v4m4-4v4"/>',
  plane: '<path d="M11 4c0-3 2-3 2 0l1 5 8 5v2l-8-2-1 5 3 2v1l-4-1-4 1v-1l3-2-1-5-8 2v-2l8-5z"/>',
  map: '<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.3 1.3M18 18l1.3 1.3M5 19l1.3-1.3M18 6l1.3-1.3"/>',
  dusk: '<path d="M2 17h20m-17 4h14M7 14a5 5 0 0110 0M12 3v3M3 7l2 2m16-2-2 2M2 13h1m18 0h1"/>',
  moon: '<path d="M21 15A10 10 0 019 3a9.4 9.4 0 1012 12zM16 2v5m-2.5-2.5h5M21 7v3m-1.5-1.5h3"/>',
  mist: '<path d="M4 14h16M1 18h16M6 22h16M6 11a6 6 0 0112 0M12 1v2M4 4l1.5 1.5M20 4l-1.5 1.5"/>',
  full: '<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>',
  shrink: '<path d="M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5"/>',
  info: '<circle cx="12" cy="12" r="9.3"/><path d="M9 9a3 3 0 116 0c0 2.5-3 2.3-3 5m0 3v.1"/>',
  gear: '<path d="M3 7h9m4 0h5M3 17h4m4 0h10"/><circle cx="14" cy="7" r="2.5"/><circle cx="9" cy="17" r="2.5"/>',
  camera:
    '<path d="M3 6h5l1.5-2h5L16 6h5a1 1 0 011 1v12a1 1 0 01-1 1H3a1 1 0 01-1-1V7a1 1 0 011-1z"/><circle cx="12" cy="13" r="4"/>',
  eye: '<path d="M2 12q10-15 20 0-10 15-20 0z"/><circle cx="12" cy="12" r="3"/>',
  sound: '<path d="M3 9h4l5-5v16l-5-5H3zM16 9q3 3 0 6m3-9q6 6 0 12"/>',
  mute: '<path d="M3 9h4l5-5v16l-5-5H3zM16 10l5 5m-5 0 5-5"/>',
  arrow: '<path d="M3 12h17M14 5l7 7-7 7"/>',
  back: '<path d="M21 12H3m7-7-7 7 7 7"/>',
  close: '<path d="M5 5l14 14M5 19 19 5"/>',
  pin: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1116 0z"/><circle cx="12" cy="10" r="2.7"/>',
  locate:
    '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.2"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>',
  compass: '<circle cx="12" cy="12" r="9.3"/><path d="M17 7l-3 7-7 3 3-7z"/>',
  route:
    '<circle cx="6" cy="18" r="3"/><circle cx="18" cy="6" r="3"/><path d="M9 18h9a3 3 0 000-6H6a3 3 0 010-6h9"/>',
  up: '<path d="M5 11l7-7 7 7M12 5v15"/>',
  down: '<path d="M5 13l7 7 7-7M12 19V4"/>',
  star: '<path d="M12 2l3 6 6.8 1-4.9 5 1.15 6.9L12 17.7l-6.05 3.2L7 14 2 9l7-1z"/>',
  house: '<path d="M2 11l10-8 10 8-2-2v12h-6v-7h-4v7H4V9"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  minus: '<path d="M5 12h14"/>',
  search: '<circle cx="10" cy="10" r="6.6"/><path d="M15 15l6 6"/>',
  pause: '<path d="M8 5v14M16 5v14" stroke-width="4"/>',
  cameraOff: '<path d="M3 3l18 18m-13-3H2V6h4m5 0h11v12h-2M7 21h10M12 18v3"/>',
  play: '<path d="M6 4v16l13-8z" fill="currentColor"/>',
  hill: '<path d="M2 20h20L14 5 4 20m7-10 3 3 3-3m0 1 1-2 4 11"/>',
  bridge: '<path d="M1 17h22M5 7v13M19 7v13M1 13q2-1 4-6 7 13 14 0 2 5 4 6M9 12v5m6-5v5"/>',
  undo: '<path d="M4 4v6h6M4 10a8 8 0 117 10"/>',
  heart: '<path d="M12 21L4 13C-3 6 6 0 12 6 18 0 27 6 20 13Z"/>',
}
export const icon = (name, w = 20) =>
  '<svg width="' +
  w +
  '" height="' +
  w +
  '" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
  (paths[name] || '') +
  '</svg>'
export const seal =
  '<svg viewBox="0 0 70 70" class="seal" aria-hidden="true"><circle cx="35" cy="35" r="33" stroke="currentColor" fill="none" stroke-width="1.7"/><circle cx="46" cy="23" r="7" fill="currentColor"/><path d="M7 41 Q20 38 25 14 Q33 42 61 41 M18 28v22m28-12v8m-14-14v13m-7-31v31M6 41h57M11 48Q22 45 34 49T59 48M17 54Q26 52 35 55T54 54" stroke-width="2.4" stroke="currentColor" fill="none" stroke-linecap="round"/></svg>'
