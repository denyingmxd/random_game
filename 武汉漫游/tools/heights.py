"""Small, reproducible 10 m CNBH sample over mapped footprints.

Wanben Wu et al., CNBH-10m (2020), CC BY 4.0. Download the X115Y31
GeoTIFF from https://zenodo.org/records/7824061 to WH_TEMP.
Statistics are height estimates and cannot validate individual storeys.
"""
import pathlib,os,sys,hashlib
import shapely as g,numpy as np
from pyproj import Transformer
root=pathlib.Path(os.environ['WH_TEMP'])
if (root/'raster').is_dir():sys.path.insert(0,str(root/'raster'))
import rasterio

class Field:
    def __init__(self):
        path=root/'CNBH10m_X115Y31.tif'
        with path.open('rb') as f:
            assert hashlib.file_digest(f,'md5').hexdigest()=='a4600b0cfd4b97df42285f6a260db649'
        with rasterio.open(path)as src:
            self.f=Transformer.from_crs(4326,src.crs.to_epsg(),always_xy=True)
            self.px=~src.transform
            u,v=self.raw(np.array([-13100,18300,18300,-13100]),np.array([-17400,-17400,12100,12100]))
            x=int(np.min(u))-18;z=int(np.min(v))-18
            w=int(np.max(u))-x+36;h=int(np.max(v))-z+36
            self.R=src.read(1,window=rasterio.windows.Window(x,z,w,h))
            self.offset=np.array([x,z])
            assert x>0 and z>0 and self.R.shape==(h,w)
            self.R[(self.R<=1)|(self.R>450)|(~np.isfinite(self.R))]=0
    def raw(self,x,z):
        E,N=self.f.transform(114.29+x/95950,30.55-z/110866)
        return self.px*(np.asarray(E),np.asarray(N))
    def project(self,xy):
        return np.column_stack(self.raw(*xy.T))-self.offset
    def sample(self,p):
        # Intersect pixel centres with the footprint and take quantiles over
        # nonzero observations only. Centres outside are never counted.
        p=g.transform(p,self.project)
        limits=g.bounds(p)
        ix,iy=np.ceil(limits[:,:2]-.5).astype('i4').T
        jx,jy=np.floor(limits[:,2:]-.5).astype('i4').T
        nx,ny=np.maximum(0,jx-ix+1),np.maximum(0,jy-iy+1)
        m=nx*ny
        out=np.zeros((len(p),6),dtype=np.float32)
        for start in range(0,len(p),9500):
            sl=slice(start,start+9500)
            indices=np.arange(start,min(start+9500,len(p)))
            n=np.repeat(indices,m[sl])
            if not len(n):continue
            k=np.arange(len(n))-np.repeat(np.cumsum(m[sl])-m[sl],m[sl])
            x=ix[n]+k%nx[n]
            y=iy[n]+k//nx[n]
            contained=g.contains_xy(p[n],x+.5,y+.5)
            data=self.R[y,x]
            ok=contained&(data>0)
            v,k=data[ok],n[ok]
            order=np.lexsort((v,k))
            v=v[order]
            ids,j,c=np.unique(k[order],return_index=True,return_counts=True)
            if not len(ids):continue
            out[ids,0]=c
            out[indices,1]=np.bincount(n[contained]-start,minlength=len(indices))
            for a,percent in enumerate([.25,.5,.75,.9]):
                off=(c-1)*percent
                lo=np.floor(off).astype(int)
                high=np.ceil(off).astype(int)
                out[ids,a+2]=v[j+lo]+(v[j+high]-v[j+lo])*(off-lo)
        return out

def sample(native,other):
    dst=root/'height-pairs.npz'
    h=hashlib.sha256(g.get_coordinates(native).tobytes()+g.get_coordinates(other).tobytes()).hexdigest()
    if dst.exists():
        cache=np.load(dst)
        if cache['stamp']==h:return cache['osm'],cache['cbmf']
    r=Field()
    osm=r.sample(native)
    cbmf=r.sample(other)
    np.savez(dst,stamp=h,osm=osm,cbmf=cbmf)
    return osm,cbmf

def local_match(p,known,raster,allowed,trial=False):
    """Adjacent repeated floor plates. Use a neighbour only with a
    compatible perimeter, bearing, and remote estimate. Avoid validation
    leakage by masking all buildings of a test fold together.
    """
    a=g.area(p)
    l=g.length(p)
    m=g.get_coordinates(g.centroid(p))
    corners=g.bounds(p)
    w=corners[:,2:]-corners[:,:2]
    f=np.flatnonzero(known>0)
    q=np.flatnonzero(allowed)
    if not len(f)or not len(q):return np.zeros(len(p))
    u,v=g.STRtree(g.points(m[f])).query(g.points(m[q]),predicate='dwithin',distance=170)
    i,j=q[u],f[v]
    gap=np.linalg.norm(m[i]-m[j],axis=1)
    dA=np.abs(a[i]/a[j]-1)
    dL=np.abs(l[i]/l[j]-1)
    dW=np.max(np.abs(w[i]/np.maximum(1,w[j])-1),axis=1)
    pix=np.abs(raster[i,3]-raster[j,3])
    valid=(dA<=.185)&(dL<.15)&(dW<.20)&(pix<6.)&(gap>5)
    if trial:valid&=((i%5)!=(j%5))
    rank=(gap*.004+dA*3+dL*2+dW*2+pix*.067)
    idx=np.flatnonzero(valid&(rank<1.39))
    order=idx[np.argsort(rank[idx])]
    take=np.zeros(len(p))
    used={}
    for k in order:
        if i[k]in used:continue
        used[i[k]]=k
        take[i[k]]=known[j[k]]
    return take
def predict(raster,area):
    samples,allp,q1,c,q3,q9=raster.T
    # CNBH saturates below high-rise roof levels. Use a conservative
    # conversion based on local height bands, never exact floor counts.
    cn=np.interp(c,[6,11,14,17,21,24,27,30,33,36,40],[4,7,11,16.5,21,27,35,49,67,80,85])
    limit=np.interp(area,[100,170,275,420,520,4800,8000,14500],[7,10,19,33,75,84,39,24])
    cn=np.minimum(limit,cn)
    usable=(area>=145)&(c>0)&(samples>=2)&(samples>=allp*.45)
    return cn,usable
def combine(model,cn,raster,usable):
    c=raster[:,3]
    v=model.copy()
    a=usable&(c>22)&(model<36)&(cn>model)&(model>7)
    v[a]=np.minimum(.5*model[a]+.5*cn[a],model[a]*1.9)
    b=usable&(c<15)&(model<20)&(model>4)
    v[b]=.79*v[b]+.21*cn[b]
    return v

def estimate(osm,bp,model,raster,parts,report):
    area=g.area(bp)
    actual=np.array([a[0]*.1 for a in osm['blocks']])
    flags=np.array([a[1]&96 for a in osm['blocks']])
    kind=np.array([a[1]&15 for a in osm['blocks']])
    ids=np.array(osm['blockids'])
    # Nearly all conflicts are one bulk cohort of 1-storey apartments and
    # generic outlines. Do not discard unrelated single-storey annotations.
    cohort=(flags==64)&(actual<5.5)&(ids>=1549233200)&(ids<=1551162842)
    clean=(flags!=0)&(~cohort)&(~np.isin(ids,np.array(list(map(int,parts.keys())))))&(actual<190)
    cn,usable=predict(raster,area)
    proxy=combine(model,cn,raster,usable)
    def err(y,mask):
        v=np.abs(y[mask]-actual[mask])
        return [len(v),*np.round([np.mean(v),np.median(v),np.quantile(v,.9)],2).tolist()]
    valid=clean&(actual>4)&(actual<145)
    masked=local_match(bp,np.where(valid,actual,0),raster,valid,trial=True)
    report['nearbyCheck']=err(masked,masked>0)
    report['rasterCheck']=err(cn,clean&usable)
    report['blendCheck']=err(proxy,clean&usable&(model>0))
    report['modelCheck']=err(model,clean&usable&(model>0))
    # Keep churches, shelters and small ancillary structures low. Do not
    # replace an ordinary explicit height/floor count, even when sources differ.
    query=(flags==0)&(kind!=6)&(kind!=7)
    supports=(model>10)&(raster[:,3]>12)|(model==0)&(raster[:,3]>18)&(raster[:,0]>=4)
    suspect=cohort&usable&supports&(area>210)&(kind!=5)&(kind!=6)&(kind!=7)
    eligible=(query|suspect)&~np.isin(ids,np.array(list(map(int,parts.keys()))))
    related=local_match(bp,np.where(valid,actual,0),raster,eligible)
    results=np.zeros(len(actual))
    code=np.zeros(len(actual),dtype='i1')
    default=eligible&(model==0)&usable
    results[default]=cn[default]
    code[default]=2
    fromshape=eligible&(model>0)
    results[fromshape]=proxy[fromshape]
    code[fromshape]=1
    code[fromshape&(np.abs(model-proxy)>.05)]=3
    same=related>0
    results[same]=related[same]
    code[same]=4
    code[suspect]=5
    # Limit the influence of the coarse raster on protected low uses.
    limit=np.where((kind==5)&(code==2),18,np.where((kind==4)&(code==2),24,200))
    results=np.minimum(results,limit)
    report['estimateSources']=[int(sum(code==v))for v in range(6)]
    return np.rint(results*10).astype(int).tolist(),''.join(str(v)for v in code)
