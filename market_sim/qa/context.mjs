import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {decodeTape} from '../src/market.mjs'
import {Exchange} from '../src/exchange.mjs'
import {KEYS,dayOf} from '../src/universe.mjs'
export const tape=decodeTape(JSON.parse(gunzipSync(readFileSync(new URL('../data/tape.json.gz',import.meta.url)))))
export const history=(start='2024-01-02',end='2026-12-28',areas=KEYS,extra={})=>new Exchange(tape,
  {mode:'history',areas,start:dayOf(start),end:dayOf(end),initial:500000,...extra})
export const future=(seed=20261229,days=366,extra={})=>new Exchange(tape,
  {mode:'future',start:tape.last+1,end:tape.last+1+days,initial:500000,seed,areas:KEYS,...extra})
export const order=(code,qty,extra={})=>({code,qty,side:'buy',kind:'market',...extra})
export const reload=e=>{
  const state=JSON.parse(JSON.stringify(e.s))
  return new Exchange(tape,state.cfg,state)
}
