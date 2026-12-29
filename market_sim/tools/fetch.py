"""Optional source downloader. The game and its offline build don't use the network."""
import argparse
import concurrent.futures
import json
import threading
import time
from pathlib import Path
from urllib.parse import quote
import requests

ROOT = Path(__file__).resolve().parents[1]
INPUT = json.loads((ROOT/"tools/inputs.json").read_text(encoding="utf-8"))
LOCAL = threading.local()

def resources():
    def file(key, path):
        repo, rev = INPUT["sources"][key]
        return f"https://huggingface.co/datasets/{repo}/resolve/{rev}/{quote(path)}"

    yield "ecb.zip", INPUT["ecb"], 3
    yield "dojo.parquet", file("daily", "data.parquet"), 460

    yield "div.parquet", file("ca","parquet/xdxr/gbbq.parquet"), 6
    yield "usdiv.parquet", file("events","data/US/stock_dividend_events.parquet"), 5
    yield "usaction.parquet", file("events","data/US/stock_split_events.parquet"), 1
    yield "cndays.txt", file("cn", "cn_data/calendars/day.txt"), 1
    for code in INPUT["us"]:
        yield f"us-{code}.parquet", file("us", f"data/daily/{code}.parquet"), 2
    for letter in sorted({s[0] for s in INPUT["coin"]}):
        yield f"crypto-{letter}.csv", file("coin", letter+"*.csv"), 96
    for code in INPUT['cnfund']:
        area = 'SH' if code.startswith('5') else 'SZ'
        yield f'ETF-{code}.parquet', file('etf',f'data/etf_1m/{area}/{code}.parquet'), 20
    for key in "close open low high volume".split():
        for code in INPUT["cn"]:
            slug = ("sh" if code.startswith("6") else "sz")+code
            yield f"cn-{code}-{key}.bin", file("cn",f"cn_data/features/{slug}/{key}.day.bin"), 1

def fetch(task):
    base, (name,url,max_mb) = task
    target = base/name
    if target.is_file() and target.stat().st_size > 50:
        return None
    if not hasattr(LOCAL,"session"):
        LOCAL.session = requests.Session()
    for attempt in range(3):
        try:
            with LOCAL.session.get(url,stream=True,timeout=(14,65)) as r:
                r.raise_for_status()
                n = 0
                part = target.with_suffix(target.suffix+".part")
                with part.open("wb") as output:
                    for chunk in r.iter_content(262144):
                        n += len(chunk)
                        if n > max_mb*1024*1024:
                            raise ValueError("Larger than the expected source file")
                        output.write(chunk)
                if n < 50 or (target.suffix==".bin" and n%4):
                    raise ValueError("Incomplete file")
                part.replace(target)
                return None
        except (requests.RequestException,ValueError,OSError) as e:
            if attempt==2:
                return (name,type(e).__name__,getattr(getattr(e,'response',None),'status_code',None))
            time.sleep(3+attempt*4)

if __name__=="__main__":
    arg=argparse.ArgumentParser()
    arg.add_argument("directory",nargs="?",type=Path,default=ROOT/".cache")
    base=arg.parse_args().directory
    base.mkdir(parents=True,exist_ok=True)
    jobs=[(base,r) for r in resources()]
    failures=[]
    with concurrent.futures.ThreadPoolExecutor(4) as workers:
        for i,failed in enumerate(workers.map(fetch,jobs),1):
            if failed:
                print("Source unavailable",failed,flush=True)
                failures.append(failed)
            if i%25==0 or i==len(jobs):
                print(f"{i}/{len(jobs)} files checked",flush=True)
    if failures: raise SystemExit(f"{len(failures)} unavailable files")
    from etfs import collect_us_prices
    collect_us_prices(base,INPUT['sources']['events'],INPUT['us']+INPUT['usfund'])
