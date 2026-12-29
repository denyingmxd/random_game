"""Turn versioned public research datasets into a compact, offline daily tape.

Use fetch.py first. Normal HTML builds only need the checked-in gzip archive.
Dates in the archive are integer UTC days, used as local *date labels*. No OHLC
bars are fabricated on exchange holidays, suspensions or before the first quote.
"""
import argparse
import gzip
import json
from pathlib import Path
import numpy as np
import pandas as pd
import pyarrow.parquet as pq
from fetch import ROOT, INPUT as conf

day = lambda t: int(pd.Timestamp(t).value // 86_400_000_000_000)
START, END = conf['start'], conf['end']
FIELDS = ['open', 'high', 'low', 'close']
COLS = FIELDS + ['volume']
cn_keys = [s + ('.SS' if s[0]=='6' else '.SZ') for s in conf['cn']]


def cn_bars(p):
    cal = pd.to_datetime((p/'cndays.txt').read_text().splitlines())
    def prices(code, field):
        arr = np.fromfile(p/f'cn-{code}-{field}.bin', dtype='<f4')
        start = int(arr[0])
        return pd.Series(arr[1:].astype(float), index=cal[start:start+len(arr)-1])
    # Qlib has unadjusted OHLC. Corporate records are per ten shares.
    actions = pd.read_parquet(p/'div.parquet')
    actions = actions[(actions.category==1) & actions.code.isin(conf['cn'])].copy()
    actions.index = pd.to_datetime(actions.datetime.astype(str))
    latest = pq.read_table(p/'dojo.parquet', filters=[('symbol','in',cn_keys)],
        columns=['bar_time','symbol','open','high','low','close','vol','adj_factor_cum','dividends','splits']
    ).to_pandas().set_index('bar_time').sort_index().rename(columns={'vol':'volume'})
    for symbol in cn_keys:
        code = symbol[:6]
        old = pd.DataFrame({k: prices(code,k) for k in COLS}).sort_index()
        old = old.loc[START:'2024-12-31'].dropna(subset=COLS).copy()
        act = actions[(actions.code==code) & (actions.market==int(code[0]=='6'))].loc[lambda a: a.index.isin(old.index)]
        # Only two subscriptions in the chart warm-up. No rights offering may
        # pass into a playable period without implementing its cash allocation.
        rights = act[act.peigu_houzongguben>0]
        assert all(d<pd.Timestamp('2020-01-01') for d in rights.index), (code,'playable rights issue')
        old['rights'] = (rights.peigu_houzongguben/10).round(7)
        old['subscription'] = rights.peigujia_qianzongguben.round(3)
        old['dividends'] = (act.hongli_panqianliutong/10).round(5)
        old['splits'] = (1+act.songgu_qianzongguben/10).round(3)
        recent = latest.loc[latest.symbol==symbol].copy()
        # This snapshot's A-share price columns are forward adjusted to its last
        # observation. Undo with the publisher's cumulative factors before joining.
        ratio = recent.adj_factor_cum.iloc[-1] / recent.adj_factor_cum
        recent[FIELDS] = recent[FIELDS].mul(ratio,axis=0)
        table = pd.concat([old, recent.loc['2025-01-01':END]])
        table = table[table.volume>0].copy()
        table[FIELDS] = table[FIELDS].round(2)
        table['dividends'] = table['dividends'].fillna(0).round(5)
        table['splits'] = table.splits.fillna(1).clip(lower=1).round(4)
        table[['rights','subscription']] = table[['rights','subscription']].fillna(0)
        ref = (table.close.shift()-table.dividends+table.rights*table.subscription)/(table.splits+table.rights)
        ratio = np.where(((table.index>='2020-08-24') & code.startswith('3')) | code.startswith('688'), .20,.10)
        delta = np.maximum(table.high-ref*(1+ratio),ref*(1-ratio)-table.low)
        if code.startswith('688') and str(table.index[0])[:10]>START:
            delta=delta.iloc[5:]  # STAR Market has no limit on the first five IPO sessions
        assert not (delta>.02).any(), (code,delta[delta>.02].head())
        yield code, table


# Missing from the actions table, confirmed by the issuers and the adjusted
# close discontinuities. Gross distributions per US-listed ADS in USD.
# Alibaba March 2025 results, p. 4, and TSMC dividend history (4Q24 and 1Q25).
# See data/README.md for the corresponding primary source URLs.
ADS_CASH = {
    'BABA': {'2025-06-12': 2.00},
    'TSM': {'2025-06-12': .780305, '2025-09-16': .821965},
}


def us_bars(p):
    warm=pd.read_parquet(p/'us-selected.parquet',filters=[('symbol','in',conf['us'])])
    warm.index=pd.to_datetime(warm.report_date)
    warm=warm.sort_index().loc[START:'2020-12-31']
    dividends = pd.read_parquet(p/'usdiv.parquet')
    splits = pd.read_parquet(p/'usaction.parquet')
    for code in conf['us']:
        table = pd.read_parquet(p/f'us-{code}.parquet')
        table.index = pd.to_datetime(table.date)
        table = table.sort_index().loc[START:END].copy()
        # The main sample begins on 2019-12-30. Compare the two vendors
        # during the following year before adding the preceding chart history.
        if table.index[0] == pd.Timestamp('2019-12-30'):
            source=warm.loc[warm.symbol.eq(code),COLS].astype(float)
            overlap=source.index.intersection(table.index)
            assert len(overlap)>=245 and np.allclose(source.close.loc[overlap],
                table.close.loc[overlap],rtol=.00002,atol=.0001), (code,'warm-up prices')
            assert np.allclose(source.volume.loc[overlap],
                table.volume.loc[overlap],rtol=.001,atol=200), (code,'warm-up volume')
            earlier=source.loc[START:'2019-12-29']
            assert earlier.index[-1]==pd.Timestamp('2019-12-27')
            table=pd.concat([earlier,table])
        table['splits'] = 1.
        table['dividends'] = 0.
        for s in splits[splits.symbol==code].itertuples():
            d = pd.Timestamp(s.report_date)
            if d in table.index:
                a,b = map(float, s.split_factor.split(':'))
                table.loc[d,'splits'] = a/b
        # The US source adjusts old OHLCV for later stock splits. Restore nominal
        # prices and shares so owning across a split and buying afterwards agree.
        later = table.splits.shift(-1,fill_value=1)[::-1].cumprod()[::-1]
        adjustment = table.adj_close / table.close
        implied = (1-adjustment.shift()/adjustment)*table.close.shift()
        for e in dividends[dividends.symbol==code].itertuples():
            d = pd.Timestamp(e.report_date)
            if d in table.index and e.amount >= 0:
                paid = float(e.amount)
                # Some small payments were rounded to zero by the actions source.
                if not paid and 0 < implied.loc[d] < .005:
                    paid = round(implied.loc[d],4)
                table.loc[d,'dividends'] += paid
        for ex_date, cash in ADS_CASH.get(code, {}).items():
            assert ex_date in table.index and abs(implied.loc[ex_date]-cash)<.002
            table.loc[ex_date, 'dividends'] = cash
        table['dividends'] = (table.dividends*later).round(6)
        table[FIELDS] = table[FIELDS].mul(later,axis=0).round(2)
        table['volume'] = table.volume/later
        yield code, table


def cn_funds(p):
    actions=pd.read_parquet(p/'div.parquet')
    symbols=[c+('.SS' if c.startswith('5') else '.SZ') for c in conf['cnfund']]
    end=pq.read_table(p/'dojo.parquet',filters=[('symbol','in',symbols)],
        columns=['bar_time','symbol','open','high','low','close','vol','adj_factor_cum','dividends','splits']
        ).to_pandas().set_index('bar_time').sort_index().rename(columns={'vol':'volume'})
    for code,symbol in zip(conf['cnfund'],symbols):
        bars=pd.read_parquet(p/f'ETF-{code}.parquet')
        g=bars.groupby(bars.timestamp.dt.floor('D')).agg(
            dict(open='first',close='last',low='min',high='max',volume='sum')).loc[START:END]
        # One zero-volume placeholder in 159915 has no trades. Never invent a bar.
        g=g.loc[g.volume>0].copy()
        g['dividends']=0.
        g['splits']=1.
        act=actions[(actions.code==code)&(actions.market==int(symbol.endswith('.SS')))]
        for event in act.itertuples():
            d=pd.Timestamp(str(event.datetime))
            if d in g.index:
                if event.category==1:
                    g.loc[d,'dividends']=event.hongli_panqianliutong/10
                if event.category==11:
                    g.loc[d,'splits']=event.songgu_qianzongguben
        tail=end[end.symbol.eq(symbol)].loc[g.index[-1]:END].copy()
        # For these ETFs, undetermined factors are zero in the later data feed.
        # Missing factors past the last payout imply no further adjustment; require
        # an exact OHLC match on the seam and check the subsequent band.
        factor=tail.adj_factor_cum.replace(0,np.nan).ffill().bfill()
        tail[FIELDS]=tail[FIELDS].mul(factor.iloc[-1]/factor,axis=0).round(3)
        assert np.allclose(tail.iloc[0][FIELDS].astype(float),g.iloc[-1][FIELDS].astype(float),atol=.0001), code
        tail['splits']=tail.splits.fillna(1).clip(lower=1)
        tail['dividends']=tail.dividends.fillna(0)
        df=pd.concat([g,tail.iloc[1:]])
        df[FIELDS]=df[FIELDS].round(3)
        ref=(df.close.shift()-df.dividends)/df.splits
        band=np.where(((df.index>='2020-08-24')&(code=='159915'))|(code=='588000'),.20,.10)
        delta=np.maximum(df.high-ref*(1+band),ref*(1-band)-df.low)
        assert not (delta>.002).any(),(code,delta[delta>.002].head())
        yield code,df


def us_funds(p):
    funds=pd.read_parquet(p/'us-selected.parquet',filters=[('symbol','in',conf['usfund'])])
    dividends=pd.read_parquet(p/'usdiv.parquet')
    splits=pd.read_parquet(p/'usaction.parquet')
    for code in conf['usfund']:
        df=funds[funds.symbol.eq(code)].copy()
        df.index=pd.to_datetime(df.report_date)
        df=df.sort_index().loc[START:END,COLS].astype(float)
        assert not ((splits.symbol==code)&(splits.report_date>=START)&(splits.report_date<=END)).any()
        df['splits']=1.
        df['dividends']=0.
        for act in dividends[dividends.symbol.eq(code)].itertuples():
            d=pd.Timestamp(act.report_date)
            if d in df.index: df.loc[d,'dividends']=float(act.amount)
        if code=='QQQ':
            tail=pq.read_table(p/'dojo.parquet',filters=[('symbol','=','QQQ')],
                columns=['bar_time','open','high','low','close','vol','adj_factor_cum','dividends','splits']
                ).to_pandas().rename(columns={'vol':'volume'}).set_index('bar_time').sort_index()
            tail[FIELDS]=tail[FIELDS].mul(tail.adj_factor_cum.iloc[-1]/tail.adj_factor_cum,axis=0).round(2)
            overlap=tail.index.intersection(df.index)
            assert len(overlap)>350 and (tail.close.loc[overlap]-df.close.loc[overlap]).abs().max()<.011
            tail['splits']=tail.splits.fillna(1).clip(lower=1)
            tail['dividends']=tail.dividends.fillna(0)
            df=pd.concat([df,tail.loc[df.index[-1]+pd.Timedelta(days=1):END]])
        yield code,df


def coins(p):
    names = {coin+'-USD' for coin in conf['coin']}
    selected = []
    for letter in sorted({x[0] for x in names}):
        for chunk in pd.read_csv(p/f'crypto-{letter}.csv',chunksize=100000):
            selected.append(chunk.loc[chunk.ticker.isin(names)].copy())
    data = pd.concat(selected)
    data.index = pd.to_datetime(data.timestamp,unit='s')
    data = data.sort_index().loc[START:END]
    for ticker in conf['coin']:
        table = data[data.ticker==ticker+'-USD'].dropna(subset=COLS).copy()
        table = table[table.low>0].copy()
        table['dividends'],table['splits'] = 0.,1.
        # AVAX has two isolated July records separated by a 69-day gap.
        if ticker == 'AVAX':
            table = table.loc['2020-09-22':]
        assert (table.index.to_series().diff().dropna() == pd.Timedelta(days=1)).all(), ticker
        yield ticker, table


def convert(p):
    fx = pd.read_csv(p/'ecb.zip',usecols=['Date','USD','CNY'],na_values='N/A')
    fx.index = pd.to_datetime(fx.Date)
    fx = fx.sort_index().dropna()
    rates = (fx.CNY/fx.USD).loc[START:END]
    result = {'start':day(START),'end':day(END),'version':1,
              'fx':[[day(t),round(v,6)] for t,v in rates.items()],'series':{}}
    assert rates.index[0] == pd.Timestamp(START) and rates.index[-1] == pd.Timestamp(END)
    for group,extract in [('cn',cn_bars),('cnfund',cn_funds),('us',us_bars),('usfund',us_funds),('coin',coins)]:
        key=group.removesuffix('fund')
        count, actions = 0,0
        scale = 1000000 if key=='coin' else 1000 if group=='cnfund' else 100
        for sym, df in extract(p):
            assert len(df)>100 and not df.index.has_duplicates and df.index.is_monotonic_increasing, sym
            assert df.index[-1]==pd.Timestamp(END), (sym,df.index[-1])
            assert (df[COLS]>0).all().all(), sym
            assert (df.low<=df[['close','open']].min(axis=1)).all() and (df.high>=df[['open','close']].max(axis=1)).all(), sym
            assert key=='coin' or (df.index.weekday<5).all()
            rows=[]
            if 'rights' not in df: df=df.assign(rights=0.,subscription=0.)
            for t,o,h,l,c,v,div,split,rights,subscription in df[COLS+['dividends','splits','rights','subscription']].itertuples(name=None):
                row=[day(t),round(o*scale),round(h*scale),round(l*scale),round(c*scale),round(v)]
                if div or split!=1 or rights:
                    row.extend([round(div,6),round(split,5)])
                    if rights: row.extend([rights,subscription])
                    actions += 1
                rows.append(row)
            count += len(rows)
            result['series'][sym]=[key,scale,rows]
        print(f'{group}: {len(conf[group])} tickers, {count} bars, {actions} ex-dates')
    print(len(rates),'ECB reference dates')
    raw = json.dumps(result,separators=(',',':'),allow_nan=False).encode()
    output=ROOT/'data'/'tape.json.gz'
    output.parent.mkdir(exist_ok=True)
    output.write_bytes(gzip.compress(raw,compresslevel=9,mtime=0))
    print(output.name,output.stat().st_size,'bytes')

if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('directory',nargs='?',type=Path,default=ROOT/'.cache')
    convert(ap.parse_args().directory)
