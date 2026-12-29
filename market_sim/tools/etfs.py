"""Read just selected symbol groups from the pinned US market archive."""
import concurrent.futures
import io
import time
import requests
import pyarrow as pa
import pyarrow.parquet as pq
import pyarrow.compute as pc

# Size and range index refer to the defeatbeta revision in inputs.json.
LENGTH = 479_174_164
TAIL = 524_288


class Parts(io.RawIOBase):
    def __init__(self, pieces):
        super().__init__()
        self.pos = 0
        self.pieces = pieces

    def readable(self): return True
    def seekable(self): return True
    def tell(self): return self.pos

    def seek(self, offset, whence=0):
        self.pos = [0,self.pos,LENGTH][whence]+offset
        return self.pos

    def read(self, n=-1):
        i=self.pos
        stop = min(i+n,LENGTH) if n>=0 else LENGTH
        for start,data in self.pieces:
            if start<=i and stop<=start+len(data):
                self.pos=stop
                return data[i-start:stop-start]
        raise OSError(f"Uncached Parquet segment requested: {i}…{stop}")


def collect_us_prices(base, source, symbols):
    target=base/'us-selected.parquet'
    if target.exists() and set(symbols).issubset(set(pq.read_table(target,columns=['symbol']).column(0).unique().to_pylist())):
        return
    repo,rev=source
    url=f'https://huggingface.co/datasets/{repo}/resolve/{rev}/data/US/stock_prices.parquet'

    def take(span):
        start,size=span
        part=base/f'etf-{rev[:9]}-{start}-{size}.partdata'
        if part.exists() and part.stat().st_size==size:
            return start,part.read_bytes()
        for i in range(3):
            try:
                with requests.get(url,headers={'Range':f'bytes={start}-{start+size-1}'},stream=True,timeout=(16,48)) as r:
                    r.raise_for_status()
                    if r.status_code!=206 or r.headers.get('Content-Range')!=f'bytes {start}-{start+size-1}/{LENGTH}':
                        raise OSError('Server did not return the requested Parquet range')
                    data=r.raw.read(size+1)
                    if len(data)!=size: raise OSError('Incomplete response')
                    part.write_bytes(data)
                    return start,data
            except (requests.RequestException,OSError):
                if i==2:raise
                time.sleep(2+i*2)

    footer=take((LENGTH-TAIL,TAIL))
    meta=pq.read_metadata(io.BytesIO(b'PAR1'+footer[1]))
    groups,spans=[],[]
    for i in range(meta.num_row_groups):
        g=meta.row_group(i)
        stats=g.column(0).statistics
        if not any(stats.min<=s<=stats.max for s in symbols): continue
        first=g.column(0)
        start=first.dictionary_page_offset if first.has_dictionary_page else first.data_page_offset
        size=sum(g.column(j).total_compressed_size for j in range(g.num_columns))
        groups.append(i)
        spans.append((start,size))
    with concurrent.futures.ThreadPoolExecutor(3) as pool:
        parts=[(0,b'PAR1'),footer,*pool.map(take,spans)]
    # PyArrow sees only the directory, footer and selected data, not a 479 MB download.
    source=pq.ParquetFile(Parts(parts),pre_buffer=False)
    t=source.read_row_groups(groups,use_threads=False)
    t=t.filter(pc.is_in(t.column('symbol'),value_set=pa.array(symbols)))
    assert set(t.column('symbol').unique().to_pylist())==set(symbols)
    pq.write_table(t,target,compression='zstd')
