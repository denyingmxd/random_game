"""Clip the public Hubei CBMF geodatabase and compare it to independently
mapped streets and footprints. Input coordinates are longitude & latitude.
Intermediates stay in WH_TEMP. See 地图核对.md for source/version/credits.
"""
import os,pathlib,pickle,math,collections,time,gzip,json
import pyogrio,shapely as g,numpy as np
root=pathlib.Path(os.environ['WH_TEMP'])
def get():
    if (root/'cbmf-v3.dat').exists():
        with open(root/'cbmf-v3.dat','rb') as f:return pickle.load(f)
    db=pathlib.Path(os.environ.get('WH_GDB',str(root/'Hubei.gdb')))
    meta,_,wkb,cols=pyogrio.raw.read(str(db),layer='hubei_result',
       bbox=(114.154,30.44,114.474,30.701), columns=['Height','class_pred'])
    assert meta['crs']=='EPSG:4326'
    cols=dict(zip(meta['fields'],cols))
    pp,ix=g.get_parts(g.from_wkb(wkb,on_invalid='fix'),return_index=True)
    pp=g.transform(pp,lambda x,y:((x-114.29)*95950,(30.55-y)*110866),interleaved=False)
    ok=g.is_valid(pp)&(g.area(pp)>10)
    pp=pp[ok];ix=ix[ok]
    raw=(pp,np.nan_to_num(cols['Height'][ix]),cols['class_pred'][ix])
    with open(root/'cbmf-v3.dat','wb')as f:pickle.dump(raw,f,protocol=5)
    return raw

def readosm():
    osm=json.loads(gzip.decompress((root/'osm-core.json.gz').read_bytes()))
    bp=np.asarray([g.Polygon(np.array(b[2:]).reshape(-1,2)*.5)for b in osm['blocks']])
    return osm,bp

def check(pp,bp):
    A=g.area(bp);B=g.area(pp)
    pts=g.centroid(bp)
    p2=g.centroid(pp)
    a,b=g.STRtree(p2).query_nearest(pts,max_distance=60,all_matches=False)
    dxy=g.get_coordinates(p2[b])-g.get_coordinates(pts[a])
    print('nearest matched distances',np.round(np.quantile(np.linalg.norm(dxy,axis=1),[.1,.25,.5,.75,.9]),2))
    valid=(np.abs(A[a]-B[b])/A[a]<.23)&(A[a]>180)
    print('area-matched',np.sum(valid),'median offset',np.round(np.median(dxy[valid],axis=0),2))
    print('most common offsets',collections.Counter(map(tuple,np.rint(dxy[valid]/2).astype(int).tolist())).most_common(9))
    # Cross correlation in a 1.6 km search window. Check for a systematic shift
    # even if coincidental neighbours exist in dense streets.
    pts1=g.get_coordinates(pts);pts2=g.get_coordinates(p2)
    good=(A>150)&(A<4800)
    aa=np.zeros((2600,3200),dtype=np.float32)
    bb=np.zeros_like(aa)
    for p,exclude,arr in [(pts1,good,aa),(pts2,(B>150)&(B<4800),bb)]:
        t=np.rint(p[exclude]/10).astype(int)
        np.add.at(arr,(t[:,1],t[:,0]),1)
    val=np.fft.fftshift(np.fft.irfft2(np.fft.rfft2(bb)*np.conj(np.fft.rfft2(aa))))[1220:1381,1520:1681]
    print('peak translation in metres',10*(np.unravel_index(val.argmax(),val.shape)[::-1]-np.array([80,80])),'strength vs noise',round(float(val.max())),round(float(np.median(val))))
    return a[valid],b[valid],dxy[valid]
if __name__=='__main__':
    pp,h,classes=get()
    print('CBMF',len(pp),'height',np.quantile(h,[0,.1,.25,.5,.75,.9,.95,.99,1]),'types',collections.Counter(classes).most_common(20))
    osm,bp=readosm()
    a,b,ofs=check(pp,bp)
    cp=g.get_coordinates(g.centroid(bp[a]))
    for name,x,z in [('武汉大学',6016,1586),('黄鹤楼',676,324),('汉口',-1500,-4600),('汉阳',-3900,-790),('东湖',9300,-2600),('王家湾',-8900,300),('光谷',9700,4800)]:
        q=np.linalg.norm(cp-np.array([x,z]),axis=1)<2000
        if q.any():print(name,np.sum(q),np.round(np.median(ofs[q],axis=0),2),np.round(np.quantile(np.linalg.norm(ofs[q],axis=1),[.25,.5,.75]),2))
