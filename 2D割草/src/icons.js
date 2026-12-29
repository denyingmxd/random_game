// 给菜单和营地画的一组小徽章。用同一份 SVG 符号表，倍速按钮与物品栏保持清晰。
const gold = '#ffc138',
  paper = '#fff5db',
  leaf = '#69d86b',
  gem = '#87e8fc',
  red = '#fc6256',
  purple = '#bb8bf8',
  ink = '#48293a',
  wood = '#bd6a36',
  silver = '#d4ecff'
const path = (d, c = 'none', attr = '') => '<path d="' + d + '" fill="' + c + '" ' + attr + '/>'
const disc = (x, y, r, c = paper) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/>'
const glint = (d) => path(d, 'none', 'stroke="white" stroke-width="2.6" opacity=".85"')
const star =
  path('M24 3 31 16 45 18 35 28 37 43 24 36 11 43 13 28 3 18 17 16Z', gold) + glint('M15 21 20 20 24 12')
const coin =
  disc(24, 24, 20, gold) +
  disc(24, 24, 14, '#ef9423') +
  path('M24 13 30 23 24 35 18 23Z', '#ffef77', 'stroke-width="2"') +
  glint('M12 12 Q16 7 24 7')
const defs = {
  star,
  coin,
  sword:
    path('M9 35 3 41 8 46 17 37 11 31Z', wood) +
    path('M14 26 33 6 45 3 42 16 23 34Z', silver) +
    path('M18 30 39 10', 'none', 'stroke="#82acc7"') +
    path('M5 25 10 20 29 39 24 44 17 35 13 32Z', gold) +
    disc(17, 31, 4, red),
  bow:
    path('M7 7 34 34 9 40Z', 'none', 'stroke-width="2.6"') +
    path('M7 4Q41 5 44 39L38 44Q37 15 8 11Z', gold) +
    path('M6 43 36 13M7 34 7 42 15 42') +
    path('M22 13 41 6 35 24 31 16Z', leaf),
  staff:
    path('M6 39 31 15 35 19 10 45 4 44Z', wood) +
    path('M40 22Q22 28 24 6Q7 20 22 30Q39 39 45 21Z', gold) +
    path('M34 2 37 8 44 10 39 15 40 21 33 18 27 21 28 14 24 9 31 8Z', purple, 'stroke-width="2.8"'),
  heart:
    path('M24 43C19 39 3 29 3 17C3 6 16 1 24 13C32 1 45 6 45 17C45 29 29 39 24 43Z', red) +
    glint('M10 18Q10 11 16 12'),
  shield:
    path('M24 3Q30 9 43 10L40 28Q36 39 24 45Q12 39 8 28L5 10Q18 9 24 3Z', gold) +
    path('M24 11 35 15 34 26Q31 33 24 37Q17 33 14 26L13 15Z', '#61b8eb') +
    glint('M19 20 19 25 22 29'),
  leaf: path('M9 36Q-2 8 44 4Q40 48 12 39Z', leaf) + path('M4 44 32 17M14 33 14 24M22 26 30 26'),
  wind:
    path(
      'M5 16H30C44 15 32-2 25 9M3 24H39Q47 23 43 16M9 32H26C41 33 30 50 24 41',
      'none',
      'stroke-width="7"'
    ) +
    path(
      'M5 16H30C44 15 32-2 25 9M3 24H39Q47 23 43 16M9 32H26C41 33 30 50 24 41',
      'none',
      'stroke="#affaff" stroke-width="3"'
    ),
  zap: path('M21 4H39L27 20H42L14 45 19 27H6Z', gold) + glint('M24 10 17 20'),
  bee:
    path('M16 22Q-1 4 13 4Q23 3 27 20Q39-2 44 11Q47 22 30 25', silver) +
    path('M13 24 4 30 13 32', ink) +
    path('M12 21C24 10 45 18 43 31S22 45 13 38Q5 29 12 21Z', gold) +
    path('M23 18Q16 29 25 41M32 19Q26 28 32 40', 'none', 'stroke-width="5"') +
    disc(37, 27, 1.7, ink),
  snow:
    path(
      'M24 4V44M6 14 42 34M6 34 42 14M15 8 24 16 33 8M15 40 24 32 33 40M6 23 15 19 13 10M35 10 33 19 42 23M6 25 15 29 13 38M35 38 33 29 42 25',
      'none',
      'stroke-width="5.5"'
    ) +
    path('M24 4V44M6 14 42 34M6 34 42 14', 'none', 'stroke="#99edff" stroke-width="3"') +
    disc(24, 24, 6, gem),
  fire:
    path('M23 3Q37 11 36 24L41 18Q50 43 24 45Q1 45 7 23L13 27Q12 18 23 3Z', red) +
    path('M25 21Q37 38 25 44Q12 43 18 30L21 33Z', gold, 'stroke-width="2.1"'),
  thorn:
    path('M8 8 21 14 25 3 31 16 44 12 38 25 46 33 34 34 32 45 21 39 11 44 11 33 2 30 12 22Z', leaf) +
    disc(25, 26, 10, '#9fe652') +
    path('M24 19V27M24 32V32'),
  meteor:
    path('M45 4 38 26Q35 46 16 44Q1 41 5 25Q8 15 23 10L20 18Z', red) +
    disc(20, 29, 11, gold) +
    glint('M14 29 18 25'),
  bomb:
    path('M27 17Q27 1 38 9M33 3 42 14M42 3 35 12', 'none', 'stroke-width="4.2"') +
    path('M17 20V12H30V20', '#ffba59') +
    disc(22, 30, 15, '#685981') +
    glint('M13 28Q14 23 19 22'),
  fist:
    path('M10 33Q3 28 5 16Q5 10 12 11Q13 3 21 8Q28 1 33 9Q44 8 42 18L39 29L32 39H16Z', '#f38259') +
    path('M12 11V20M21 8V17M32 9V18M8 27Q10 18 24 22Q29 26 23 30L19 30') +
    path('M10 36 35 34 35 43 11 45Z', gold),
  target:
    disc(23, 25, 20, paper) +
    disc(23, 25, 14, red) +
    disc(23, 25, 8, paper) +
    disc(23, 25, 2, ink) +
    path('M23 25 37 11') +
    path('M30 17 31 9 39 3 39 9 46 9 39 16Z', gold),
  wing:
    path('M4 33Q6 21 13 19Q26 16 44 4Q43 15 36 20L43 18Q40 29 31 31L36 32Q26 44 11 40Z', silver) +
    path('M14 32 31 21M20 36 27 32') +
    disc(10, 37, 6, gold),
  hour:
    path('M10 6H38Q38 17 28 24Q38 31 38 42H10Q10 31 20 24Q10 16 10 6Z', gem) +
    path('M17 13H31L24 21Z M16 38 24 29 32 38Z', gold, 'stroke-width="1.8"') +
    path('M8 3H40V9H8Z M8 39H40V45H8Z', wood),
  drop: path('M24 3Q41 23 41 30A17 15 0 0 1 7 30Q7 23 24 3Z', '#ef5271') + glint('M14 28Q11 35 20 38'),
  crown:
    path('M7 37 3 11 15 21 24 5 33 21 45 11 41 37Z', gold) +
    path('M7 34H41V42H7Z', '#ff962f') +
    path('M24 19 29 25 24 31 19 25Z', red) +
    disc(4, 10, 2, paper) +
    disc(44, 10, 2, paper),
  arrow:
    path('M7 33 3 42 15 44 21 34 14 27Z', leaf) +
    path('M10 38 36 12', 'none', 'stroke-width="6"') +
    path('M21 13 45 3 36 26 31 17Z', silver),
  moon:
    path('M29 4C-2 3-6 42 23 45Q41 45 45 27C23 40 13 13 29 4Z', gold) +
    path('M37 4 40 10 46 13 40 16 37 22 34 16 28 13 34 10Z', purple),
  boot:
    path('M5 32Q8 26 17 25L14 8 38 6 43 32V41L6 43Z', wood) +
    path('M10 5 41 3 42 13 11 15Z M5 36 43 34 43 42 5 43Z', gold) +
    path('M17 23 24 21M13 27 20 27'),
  gem:
    path('M4 18 13 6H35L44 18 24 44Z', gem) +
    path('M4 18H44M13 6 17 18 24 44 32 18 35 6M17 18 24 6 32 18', 'none', 'stroke-width="2"'),
  apple:
    path('M24 15Q7 6 4 23Q4 42 17 44L24 42 30 44Q44 42 44 23Q41 8 24 15Z', '#fa5345') +
    path('M24 14 21 5M24 13Q26 2 40 4Q37 14 24 13Z', leaf) +
    glint('M12 26 14 21 18 20'),
  potion:
    path('M17 4H31V18Q45 23 41 37Q39 46 24 45Q8 46 6 35Q4 24 17 18Z', silver) +
    path('M12 28Q19 25 25 28T36 27Q42 41 24 41Q8 41 12 28Z', red, 'stroke-width="2"') +
    path('M15 3H33V11H15Z', wood) +
    glint('M20 34H28M24 30V38'),
  refresh: path('M39 16A16 16 0 1 0 40 31 M39 5V17H27', 'none', 'stroke-width="6"'),
  gear:
    path(
      'M18 4H30L32 10 39 9 45 19 40 24 45 30 39 39 32 38 30 44H18L16 38 9 39 3 30 8 24 3 19 9 9 16 10Z',
      gold
    ) + disc(24, 24, 8, paper),
  bag:
    path('M14 15Q14 4 24 4T34 15M10 21H5V39H12M38 21H43V39H37', 'none', 'stroke-width="4.7"') +
    path('M10 41Q4 11 16 11H32Q44 11 38 41Z', wood) +
    path('M9 14H39L37 26H11Z', gold) +
    path('M20 23H28V31H20Z', paper),
  trophy:
    path('M13 11H4Q4 27 18 27M35 11H44Q44 27 30 27', 'none', 'stroke-width="5"') +
    path('M12 6H36Q37 25 27 30V36L36 38V44H12V38L21 36V30Q11 25 12 6Z', gold) +
    path('M24 10 27 15 33 16 29 20 30 25 24 23 18 25 19 20 15 16 21 15Z', '#fff5ae', 'stroke-width="1.6"'),
  crownleaf:
    path('M23 41Q-1 35 8 7Q28 13 23 41Z', leaf) +
    path('M23 42Q20 13 45 11Q45 32 23 42Z', '#b1ef4c') +
    path('M23 42 13 20M23 42 36 24'),
  shop:
    path('M8 22H40V43H8Z', gold) +
    path('M16 43V28H28V43Z', wood) +
    path('M4 15 10 5H38L44 15V20Q39 28 34 20Q29 28 24 20Q19 28 14 20Q9 28 4 20Z', red) +
    path('M18 7 16 18 M30 7 32 18', 'none', 'stroke="#fff3d8" stroke-width="5"'),
  boss:
    path('M14 21Q0 17 3 4Q14 10 19 9M34 21Q48 17 45 4Q34 10 29 9', gold) +
    path('M11 35Q2 31 6 19Q9 9 24 10Q40 9 42 20Q46 32 37 35L35 43H13Z', paper) +
    path('M13 22 21 26Q14 34 13 22M35 22 27 26Q34 34 35 22', ink) +
    path('M21 39V43M27 39V43'),
  dash: path('M6 8 23 24 6 40H17L34 24 17 8Z', gem) + path('M30 9 45 24 30 39', 'none', 'stroke-width="5"'),
  sound: path('M5 18H14L25 8V40L14 30H5Z', gold) + path('M31 17Q38 24 31 31M37 10Q49 24 37 38'),
  mute:
    path('M4 18H13L24 8V40L13 30H4Z', '#d8c4b5') +
    path('M31 18 43 30M43 18 31 30', 'none', 'stroke-width="5"'),
  full: path('M6 19V7H18M30 7H42V19M6 29V41H18M30 41H42V29', 'none', 'stroke-width="5.3"'),
  help:
    path('M13 16Q14 5 26 6Q37 7 36 16Q36 22 28 25Q23 27 23 31', 'none', 'stroke-width="6.4"') +
    disc(23, 40, 2.6, ink),
  pause: path('M10 7H19V41H10Z M29 7H38V41H29Z', ink),
  play: path('M12 6 40 24 12 42Z', ink),
  next: path('M9 20H27V10L43 24 27 38V28H9Z', ink),
  close: path('M10 10 38 38M38 10 10 38', 'none', 'stroke-width="6"'),
  check: path('M6 24 19 36 42 11', 'none', 'stroke-width="7"'),
  lock:
    path('M12 20Q10 5 24 5Q38 5 36 20', 'none', 'stroke-width="5"') +
    path('M7 18H41V43H7Z', gold) +
    path('M24 27V35'),
  home:
    path('M7 21 24 5 41 21V42H7Z', gold) +
    path('M18 42V28H30V42Z', wood) +
    path('M3 19 24 2 45 19 41 24 24 10 7 24Z', red),
  map:
    path('M4 10 17 5 31 10 44 5V39L31 44 17 39 4 44Z', paper) +
    path('M17 5V39M31 10V44', 'none', 'stroke-width="2"') +
    path('M35 19Q35 12 28 12Q21 12 21 19Q21 23 28 29Q35 23 35 19Z', red) +
    disc(28, 18, 2, paper),
}
export const icon = (id, cls = '') =>
  '<svg class="icon ' + cls + '" viewBox="0 0 48 48" aria-hidden="true"><use href="#ic-' + id + '"/></svg>'
export function installIcons() {
  document.getElementById('symbols').innerHTML = Object.entries(defs)
    .map(
      ([key, shape]) =>
        '<symbol id="ic-' +
        key +
        '" viewBox="0 0 48 48"><g stroke="' +
        ink +
        '" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">' +
        shape +
        '</g></symbol>'
    )
    .join('')
}
