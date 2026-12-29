"""Shape just the wooded ridges from the one-arc-second Mapzen/Skadi cell.
The radar measures treetops and buildings too, not a bare-earth street survey.
Suppress urban clutter, taper to the shore and smooth around main carriageways.
"""
import gzip,hashlib,pickle,math
import numpy as np
import shapely as g

# x,z min/max, approximate local ground threshold in the elevation source
# and a factor for noise/trees. Values become offsets from game ground.
patches=[
 ('洪山·小洪山',3900,1080,5600,1890,42,1.0),
 ('珞珈山·狮子山',6180,370,7750,1990,37,.95),
 ('东湖磨山',10400,-1000,12700,280,36,.97),
 ('南望山',8770,1790,10150,2900,40,.92),
 ('喻家山',10180,2210,12820,3530,41,.94),
 ('湖滨山岭',8550,970,10400,1890,40,.88),
 ('风筝山·大团山',11500,1380,13350,2330,40,.92),
 ('马鞍山森林公园',13080,1550,15060,4650,42,.96),
 ('黄龙山',12800,8260,14500,9320,42,.89),
 ('狮子山·华农',5010,7350,6530,8070,38,.94),
 ('桂子山·伏虎山',5800,2830,7980,4030,43,.81),
 ('扁担山·锅顶山',-11680,-2950,-9430,-1070,40,.87),
 ('小龟山',2630,-680,3650,260,42,.79),
 ('蛇山',330,45,2150,872,39,.91),
 ('龟山',-2800,-1190,-835,-500,38,.88),
]
def smooth(x):
    t=np.clip(x,0,1)
    return t*t*(3-2*t)
def blur(r):
    p=np.pad(r,1,mode='edge')
    return (p[1:-1,1:-1]*4+p[1:-1,:-2]+p[1:-1,2:]+p[:-2,1:-1]+p[2:,1:-1])/8
def relief(city,folder):
    data=(folder/'N30E114.hgt.gz').read_bytes()
    hgt=gzip.decompress(data)
    assert len(hgt)==3601*3601*2
    raw=np.frombuffer(hgt,dtype='>i2').reshape(3601,3601).astype('float32')
    city['reliefSource']={'cell':'N30E114','sha256':hashlib.sha256(data).hexdigest(),
     'credit':'Mapzen Terrain Tiles · Skadi · SRTM (NASA / USGS) and other sources · https://github.com/tilezen/joerd/blob/master/docs/attribution.md · filtered and adjusted for simulated roads, lake levels and bridge approaches'}
    with (folder/'exclusion.dat').open('rb')as stream:lake,_,_=pickle.load(stream)
    coast=g.STRtree(g.get_parts(lake))
    roads=[]
    for row,rule in zip(city['roads'],city['rules']):
        k,ref,w,f=row[:4]
        if k>2 or f&26 or rule&4:continue
        roads.append(g.LineString(np.asarray(row[4:]).reshape(-1,2)/2))
    street=g.STRtree(roads)
    def nearest(tree,pts,shape):
        ids=tree.nearest(pts)
        return g.distance(pts,tree.geometries[ids]).reshape(shape)
    out=[]
    for name,x0,z0,x1,z1,base,scale in patches:
        step=25
        x1=x0+math.ceil((x1-x0)/step)*step
        z1=z0+math.ceil((z1-z0)/step)*step
        x,z=np.meshgrid(np.arange(x0,x1+1,step),np.arange(z0,z1+1,step))
        p=g.points(x.ravel(),z.ravel())
        # Native geodetic samples, bilinearly resampled onto a square metre grid.
        u=(.29+x/95950)*3600
        v=(.45+z/110866)*3600
        i=u.astype(int);j=v.astype(int)
        f=u-i;d=v-j
        ground=((1-f)*raw[j,i]+f*raw[j,i+1])*(1-d)+((1-f)*raw[j+1,i]+f*raw[j+1,i+1])*d
        ground=blur(ground)
        border=np.minimum.reduce([x-x0,x1-x,z-z0,z1-z])
        r=np.maximum(ground-base,0)
        r*=smooth(r/9)*smooth(border/134)*scale
        # Prevent city roofs, railway platforms and canopies from raising roads.
        dst=nearest(street,p,x.shape)
        edge=nearest(coast,p,x.shape)
        r=np.minimum(r,np.minimum(np.maximum(0,dst-15)*.25,np.maximum(0,edge-12)*.39))
        if name=='洪山·小洪山':
            r*=smooth((z-1120)/141)*smooth((1840-z)/98)
        if name=='珞珈山·狮子山':
            r*=1-smooth((z-1460)/295)*smooth((6700-x)/214)
        if name=='龟山':
            r*=smooth((-x-837)/328)
        # Filter marker-scale roughness and limit grades, not absolute survey heights.
        for k in range(7):
            p=np.pad(r,1,mode='constant')
            for a,b in [(-1,0),(1,0),(0,-1),(0,1),(-1,-1),(1,-1),(1,1),(-1,1)]:
                r=np.minimum(r,p[1+a:1+a+r.shape[0],1+b:1+b+r.shape[1]]+step*.38*math.hypot(a,b))
        r=blur(blur(r))
        r=np.minimum(r,np.minimum(np.maximum(0,dst-4)*.3,np.maximum(0,edge-2)*.4))
        r[border<1]=0
        h=np.round(r*4).astype(int)
        print('ridge',name,'cells',int((h>0).sum()),'peak',np.max(h)/4,flush=True)
        out.append([name,x0,z0,step,h.shape[1],h.shape[0],h.ravel().tolist()])
    city['relief']=out
