const icons = {
  cup: 'M6 4h12v4c0 6-3 8-6 8s-6-2-6-8z M6 6H2c0 5 1 6 5 6 M18 6h4c0 5-1 6-5 6 M12 16v4 M8 21h8',
  help: 'M9 8a3.3 3.3 0 0 1 6.5 1c0 2.8-3.5 2.3-3.5 5 M12 18v.2 M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
  sound: 'M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8 M19 5q6 7 0 14',
  mute: 'M3 9h4l5-5v16l-5-5H3z M16 9l6 6m0-6-6 6',
  full: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  exit: 'M9 3v6H3m12-6v6h6m0 6h-6v6m-6 0v-6H3',
  back: 'M21 12H4m8-8-8 8 8 8',
  next: 'M3 12h17m-8-8 8 8-8 8',
  play: 'M6 3v18l14-9z',
  go: 'M5 4l7 8-7 8m9-16 7 8-7 8',
  pause: 'M8 5v14m8-14v14',
  check: 'M4 12l5 5L21 5',
  close: 'M5 5l14 14M5 19 19 5',
  home: 'M3 11l9-8 9 8v10h-6v-7H9v7H3z',
  wing: 'M11 13 2 7l3 8 6 3m2-5 9-6-3 8-6 3M12 3l2 8-2 10-2-10z',
  shield: 'M12 2l9 4c0 8-2 12-9 16C5 18 3 14 3 6z M8 11l3 3 5-6',
  bolt: 'M14 2 4 14h7l-1 8 10-13h-7z',
  bomb: 'M18 14a7 7 0 1 1-7-7h3l2-2 3 3-2 2z M8 11q-2 1-2 4 M20 5l2-2m-6 0V1m5 7h2',
  burst: 'M4 12V7l3-4 3 4v5zM14 12V7l3-4 3 4v5z M5 16v5m4-5v2m6-2v2m4-2v5',
  health: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
  focus: 'M12 2v6m0 8v6M2 12h6m8 0h6 M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
  boost: 'M3 12l9-7 9 7 M3 19l9-7 9 7',
  star: 'M12 2l3.25 6.6 7.2 1-5.2 5.1 1.2 7.2L12 18.4l-6.45 3.5 1.2-7.2-5.2-5.1 7.2-1z',
  replay: 'M4 11a8 8 0 1 1 1.7 6M4 4v7h7',
  radio: 'M12 12h.1 M7 7q-5 5 0 10M17 7q5 5 0 10M4 4q-8 8 0 16M20 4q8 8 0 16',
  route: 'M4 5a2 2 0 1 0 0 .01M20 19a2 2 0 1 0 0 .01M7 5h9a3.5 3.5 0 0 1 0 7H8a3.5 3.5 0 0 0 0 7h7',
  key: 'M2 5h20v14H2z M6 9h.3m3.5 0h.3m3.5 0h.3m3.5 0h.3M6 12h.3m3.5 0h.3m3.5 0h.3m3.5 0h.3M8 15h8',
  mouse: 'M5 10a7 7 0 0 1 14 0v5a7 7 0 0 1-14 0zM12 7v4',
  plus: 'M4 12h16M12 4v16',
  save: 'M3 3h14l4 4v14H3zM8 3v6h8V3M8 21v-7h8v7',
  flash: 'M12 2v6m0 8v6M2 12h6m8 0h6M5 5l3 3m8 8 3 3M5 19l3-3m8-8 3-3',
}
export function icon(id) {
  return (
    '<svg class="ico" viewBox="0 0 24 24" fill="' +
    (['play', 'star', 'bolt'].includes(id) ? 'currentColor' : 'none') +
    '" stroke="currentColor" stroke-width="' +
    (id === 'pause' ? 5 : id === 'go' ? 3 : 2.1) +
    '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
    icons[id] +
    '"/></svg>'
  )
}
export const sprite = (i, w = 200, h = w) =>
  '<canvas aria-hidden="true" width="' + w + '" height="' + h + '" data-sprite="' + i + '"></canvas>'
export function logo(k = 'main') {
  const title =
    'M14 4H135L127 17H80V22H139V57H119V35H80V63H57V35H19V57H0V22H57V17H8Z M24 39H52V48H22Z M24 53H52V62H22Z M85 39H114V48H85Z M85 53H114V62H85Z M9 67H129V129H106V125H32V129H9Z M32 80V90H58V80Z M79 80V90H106V80Z M32 102V112H58V102Z M79 102V112H106V102Z M238 0H263V16H311V95H263V104Q263 111 271 111H294Q301 111 302 100H322Q320 129 299 129H259Q238 129 238 111V95H210V101H188V16H238Z M210 32V48H238V32Z M263 32V48H289V32Z M210 63V79H238V63Z M263 63V79H289V63Z'
  return (
    '<svg viewBox="0 0 422 211" class="logo" role="img" aria-label="雷电 · 破晓航线"><defs><linearGradient id="met' +
    k +
    '" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".44" stop-color="#fffdfa"/><stop offset=".5" stop-color="#cbe9ff"/><stop offset=".53" stop-color="#93cbeb"/><stop offset="1" stop-color="#f9ffff"/></linearGradient><linearGradient id="bolt' +
    k +
    '" x2="0" y2="1"><stop stop-color="#fff8ae"/><stop offset=".42" stop-color="#ffdc39"/><stop offset=".72" stop-color="#ff9312"/><stop offset="1" stop-color="#ff4d00"/></linearGradient><path id="words' +
    k +
    '" fill-rule="evenodd" d="' +
    title +
    '"/></defs>' +
    '<g transform="translate(60 20) skewX(-13)"><g stroke-linejoin="round"><use href="#words' +
    k +
    '" y="9" fill="#042748" stroke="#042748" stroke-width="13"/><use href="#words' +
    k +
    '" y="4" fill="#1472ab" stroke="#072952" stroke-width="11"/><use href="#words' +
    k +
    '" fill="url(#met' +
    k +
    ')" stroke="#ffffff" stroke-width="1.85"/></g><path fill="url(#bolt' +
    k +
    ')" stroke="#092747" stroke-width="6" d="M174 -17H215L165 46H195L115 158L150 74H126Z"/><path fill="#fff4ac" d="M175 -11H194L144 59Z"/></g>' +
    '<path d="M30 169H399L384 179H46Z M56 185H373L358 193H72Z" fill="#bfeaff"/><path d="M83 162H356L329 203H65Z" fill="#052647"/><path d="M89 159H354L331 196H70Z" fill="#ff5528"/><path d="M94 160H344" stroke="#ffd582" stroke-width="3"/>' +
    '<text x="221" y="187" font-weight="900" font-family="Microsoft YaHei, sans-serif" font-size="25" letter-spacing="14" transform="skewX(-6)" text-anchor="middle" fill="white">破晓航线</text></svg>'
  )
}
