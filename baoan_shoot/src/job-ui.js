import { passMark } from './exam.js'

export function jobRecord(g) {
  const r = g.record
  if (g.profile.job.id === 'exam')
    return r.papers
      ? (r.examBest >= passMark ? '通过' : '未通过') + ' · 最佳 ' + r.examBest + ' / 3'
      : '三题判断'
  const best = r.flights[g.settings.diff]
  return best ? '已完成 · ' + best + ' 分' : '故障无人机'
}
export function briefing(g, difficulty, close) {
  const job = g.profile.job,
    exam = job.id === 'exam'
  const intro = exam
    ? '教学楼 B 的门还开着。老师只留了三道判断题，每题选一次，作答后就能看解析。答对两道即可通过。'
    : '影石 Insta360 体验店正在联调全景航拍设备。开发版固件有个 Bug，试飞队列不断重发起飞指令。请摧毁全部 9 架失控无人机。'
  return `<section class="brief" role="dialog" aria-label="${job.title}">
     <div class="brief-top"><span>支线任务　 /　 ${g.profile.short}</span>${close}</div>
     <h2>${job.title}</h2>
     <div class="job-location"><svg class="icon"><use href="#pin"/></svg>${job.area} · ${exam ? '101 考场' : '影石体验店'}</div>
     <p class="brief-intro">${intro}</p>
     <div class="job-spec"><b>${exam ? '考试范围' : '试飞编队'}</b><strong>${exam ? 'ImageNet · CNN · Transformer' : '3 批 · 9 架 · ' + difficulty}</strong></div>
     <div class="job-spec"><b>${exam ? '考试规则' : '处置提示'}</b><span>${exam ? '不限时，重考会换题' : '先击落中继机，整组瘫痪 3 秒'}</span></div>
     <small>${exam ? '游戏内模拟考试，场地与试题为虚构设计。' : '店址、试飞事故及设备均为游戏虚构。'}</small>
     <div class="tools">
       <button class="bar main" data-action="job-site"><svg><use href="#arrow"/></svg>直达${exam ? '考场' : '店门'}</button>
       <button class="bar" data-action="job-route"><svg><use href="#path"/></svg>导航前往</button>
     </div>
     <p class="brief-foot">到达后步行靠近标记　<kbd>E</kbd>　${exam ? '开始答题' : '开始战斗'}</p>
   </section>`
}

// Small hand-drawn subject marks on the exam sheet.
function subjectMark(i) {
  const marks = [
    '<rect x="8" y="9" width="56" height="40" rx="3" transform="rotate(-10 36 29)" fill="#f1c97a"/><rect x="14" y="15" width="56" height="39" rx="3" fill="#d5e6e9"/><circle cx="55" cy="26" r="5" fill="#ffb349"/><path d="m14 47 18-20 13 14 9-6 16 14v5H14Z" fill="#69afa1"/>',
    '<path d="M7 13h43v42H7zm14 0v42m15-42v42M7 27h43M7 41h43" fill="#d1e4e9"/><path d="M22 4h41v40H22z" fill="#ffce7a" opacity=".65"/><path d="M36 4v40M49 4v40M22 17h41M22 30h41"/><path d="m52 52 11-1 6-9m-6 9-5-6" />',
    '<path d="m10 46 28-31 27 31M10 15l55 31M38 46 10 15m28 31 27-31M10 46l55-31M38 46V15" opacity=".6"/>' +
      [10, 38, 65]
        .map(
          (x) =>
            '<circle cx="' +
            x +
            '" cy="13" r="6" fill="#ffc26d"/><rect x="' +
            (x - 7) +
            '" y="42" width="14" height="12" rx="3" fill="#7dbeb3"/>'
        )
        .join(''),
  ]
  return (
    '<svg class="subject-mark" viewBox="0 0 76 62" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true">' +
    marks[i] +
    '</svg>'
  )
}

const verdict = (q) => q.answer === q.truth
const truth = (v) => (v ? '正确' : '错误')
function question(a) {
  const q = a.question,
    marked = q.answer !== null
  const options = [true, false]
    .map((v, i) => {
      const style = !marked ? '' : v === q.truth ? 'right' : v === q.answer ? 'wrong' : 'idle'
      return `<button class="option ${style}" data-exam="${v ? 'yes' : 'no'}" ${marked ? 'disabled' : ''}>
       <kbd>${i + 1}</kbd><b>${truth(v)}</b>
       <small>${q.answer === v ? '你的选择' : marked && q.truth === v ? '正确答案' : ''}</small></button>`
    })
    .join('')
  const feedback = marked
    ? `<div class="review ${verdict(q) ? 'right' : 'wrong'}" role="status"><b>${verdict(q) ? '答对了' : '答错了'}　·　应选「${truth(q.truth)}」</b><p>${q.why}</p></div>`
    : '<div class="paper-hint">选择正确或错误，作答后可查看解析。</div>'
  return `<div class="exam-progress">${a.paper.map((o, i) => `<div class="${o.answer === null ? (i === a.index ? 'now' : '') : verdict(o) ? 'right' : 'wrong'}"><span>${o.answer === null ? '0' + (i + 1) : verdict(o) ? '✓' : '×'}</span>${o.topic}</div>`).join('')}</div>
    <div class="question-head">${subjectMark(a.index)}
      <div><small>第 ${a.index + 1} 题 / 共 3 题　 ·　 判断题</small><h3>${q.topic}</h3></div>
    </div>
    <p class="prompt">${q.text}</p>
    <div class="answers">${options}</div>
    ${feedback}
    <div class="exam-foot"><span>答对 ${passMark} 题通过　·　不限时</span>
    ${marked ? `<button class="submit" data-exam="next">${a.index === a.paper.length - 1 ? '查看成绩' : '下一题'} <kbd>Enter</kbd></button>` : ''}
    </div>`
}
function results(a, r) {
  return `<div class="marking ${a.passed ? 'right' : 'wrong'}">
      <div><small>计算机视觉　/　成绩单</small>
        <h2>${a.score === 3 ? '满分通过' : a.passed ? '考试通过' : '未通过'}</h2>
        <p>本地最佳　${r.examBest} / 3　　已交卷 ${r.papers} 次</p>
      </div>
      <div class="seal"><strong>${a.score}</strong> / 3</div>
    </div>
    <div class="transcript">${a.paper
      .map(
        (q) => `<div class="${verdict(q) ? 'right' : 'wrong'}"><b>${verdict(q) ? '✓' : '×'}　${q.topic}</b>
       <span>你的选择　${truth(q.answer)}</span><span>答案　${truth(q.truth)}</span></div>`
      )
      .join('')}</div>
    <p class="grade-note">${a.passed ? '恭喜完成下园小考！可以继续巡游，也可以换卷再试。' : '答对两题就能通过。换一份试卷，再试一次吧。'}</p>
    <div class="grade-actions">
      <button data-action="menu">主菜单</button>
      <button data-exam="again">换卷重考</button>
      <button class="submit" data-action="leave-job">继续巡游 <kbd>Enter</kbd></button>
    </div>`
}
export function renderExam(g) {
  const a = g.exam
  return `<section class="exam-paper" role="dialog" aria-label="计算机视觉小考">
    <div class="paper-header"><div><svg class="icon"><use href="#book"/></svg>计算机视觉小考</div>
    <small>下园　/　教学楼 B · 101</small>
    <button data-action="exit-exam" aria-label="离开考场" title="离开考场 (Esc)"><svg><use href="#close"/></svg></button></div>
    <div class="paper-body" aria-live="polite">${a.finished ? results(a, g.record) : question(a)}</div>
  </section>`
}
