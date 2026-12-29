import {dayOf,cnDate} from './universe.mjs'
import {$,btn,icon} from './ui.mjs'

// Optional historical windows only change dates, never market access or holdings.
export const WINDOWS=[
  ['2020-01-02','2020-06-30','动荡的春天','同时观察三地报价，假期如何影响挂单？','history'],
  ['2021-01-04','2021-03-31','游戏驿站与散户','搜索 GME，试试限价与止损在跳空时的表现。','candles'],
  ['2022-03-01','2022-12-30','加息周期','对照美股、长期美债基金和持有现金的差别。','nyc'],
  ['2023-01-03','2023-08-31','芯片产业链','观察两地半导体公司与宽基 ETF 的波动。','trend'],
  ['2024-01-02','2024-05-31','比特币现货产品','体验加密货币的周末行情，和股票的休市日对照。','bitcoin'],
  ['2024-09-02','2024-12-31','秋季交易日历','跨过国庆假期，看看 A 股订单何时能成交。','shanghai'],
  ['2025-01-02','2025-08-29','分红与送股','观察比亚迪的股数、均价和除权前后的总资产。','pie'],
  ['2026-01-02','2026-12-28','最近一年','走完最近一年的行情，和等权组合对比。','archive']
].map(([s,t,name,detail,mark])=>({start:dayOf(s),end:dayOf(t),name,detail,mark}))

export function chooseWindow(home) {
  const app=home.app
  const body=`<p class="modal-caption">选一段历史，只更改起止日期。市场和本金仍由你决定。</p>
    <div class="episodes">${WINDOWS.map((w,i)=>btn('window',
      `<span class="episode-title">${icon(w.mark,18)}<strong>${w.name}</strong>${icon('right',15)}</span>
        <small>${cnDate(w.start)} — ${cnDate(w.end)}</small><span>${w.detail}</span>`,
      home.start===w.start&&home.end===w.end?'current':'',`data-num="${i}"`)).join('')}</div>`
  app.modal({title:icon('history',20)+'精选时段',size:'medium',back:'',body,action:(act,b)=>{
    if(act!=='window')return
    const w=WINDOWS[+b.dataset.num]
    home.start=w.start
    home.end=w.end
    home.span=null
    app.close()
    home.updateDates()
    app.toast(w.name+' · 已选中回放区间')
  }})
}

export function chooseSeed(home) {
  const app=home.app
  const body=`<div class="form-dialog">
    <label>情景编号<div class="box-input"><input id="seedValue" type="text" inputmode="numeric" maxlength="10" autocomplete="off" value="${home.seed??''}" placeholder="留空自动抽取"></div></label>
    <p>使用相同的开局日期、情景和编号，能重现同一段模拟行情。试试不同的操作对收益和回撤有什么影响。</p>
    <p>可输入 0 至 4294967295 的整数。开局后在设置或结算单中查看编号。</p>
  </div>`
  app.modal({title:icon('shuffle',20)+'固定模拟行情',body,
    footer:btn('clear','恢复随机','outline')+btn('ok','确定','primary'),action:act=>{
      if(act!=='ok'&&act!=='clear')return
      const value=act==='clear'?'':$('#seedValue').value.trim()
      if(value&&(!/^\d{1,10}$/.test(value)||Number(value)>4294967295)){
        app.toast('请输入 0 至 4294967295 的整数','warn')
        return
      }
      home.seed=value?Number(value):null
      app.close()
      home.refresh()
    }})
  $('#seedValue').select()
}
