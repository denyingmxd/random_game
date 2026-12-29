"""Register supplementary CBMF polygons on a coarse, locally fitted grid.
Do not add speculative infill. Prefer OSM heights, floor counts and polygons.
Call after compile.py. Regenerate the vegetation after the two imports.
"""
import time
from footprints import root,np,g,get,readosm,pathlib,collections,gzip,json,pickle
out=pathlib.Path(__file__).resolve().parents[1]/'assets'
start=time.time()
def log(*s):print(round(time.time()-start,1),*s,flush=True)
pp,h,cls=get()
osm,bp=readosm()
bp=g.make_valid(bp)
A=g.area(bp);B=g.area(pp)
pa=g.centroid(bp);pb=g.centroid(pp)
ac=g.get_coordinates(pa);bc=g.get_coordinates(pb)
ix,jx=g.STRtree(pb).query(pa,predicate='dwithin',distance=22)
ok=(A[ix]>145)&(A[ix]<4600)&(np.abs(B[jx]/A[ix]-1)<.23)&(np.abs(g.length(pp[jx])/g.length(bp[ix])-1)<.19)
ix=ix[ok];jx=jx[ok]
delta=ac[ix]-bc[jx]
# Shape overlap after translation. Avoid false correspondences between
# adjacent repeated apartment blocks by preferring closer, mutual matches.
coords,ixy=g.get_coordinates(pp[jx],return_index=True)
test=g.set_coordinates(pp[jx],coords+delta[ixy])
q=g.area(g.intersection(bp[ix],test));iou=q/(A[ix]+B[jx]-q)
cost=np.linalg.norm(delta,axis=1)+43*(1-iou)
ii=set();jj=set();good=[]
for k in np.argsort(cost):
    if iou[k]<.67 or ix[k] in ii or jx[k] in jj:continue
    ii.add(ix[k]);jj.add(jx[k]);good.append(k)
i=ix[good];j=jx[good]
pos=bc[j];shifts=ac[i]-pos
hold=(i%5==1)
train=~hold
log('anchors',len(i),'held out',sum(hold))
# 480 metre grid with robust variable neighbourhood radius. Do not move
# sparsely matched outskirts by more than the nearby control points suggest.
sx,sz,step=-13440,-17280,480
grid=np.zeros((68,63,2))
for k in range(grid.shape[0]):
    for l in range(grid.shape[1]):
        x,z=sx+step*k,sz+step*l
        d=(pos[:,0]-x)**2+(pos[:,1]-z)**2
        for radius in (480,780,1350,1900):
            ids=np.where((d<radius**2)&train)[0]
            if len(ids)>=11:break
        if len(ids)<5:continue
        s=shifts[ids]
        local=np.median(s,axis=0)
        err=np.linalg.norm(s-local,axis=1)
        w=np.exp(-d[ids]/(radius*.65)**2)/(1+(err/5.3)**2)
        grid[k,l]=np.clip(np.average(s,axis=0,weights=w),-12,12)*min(1,len(ids)/12)
def correction(a):
    f=(a-[sx,sz])/step
    x,z=np.clip(f.astype(int),[0,0],np.array(grid.shape[:2])-2).T
    u,v=(f-np.column_stack([x,z])).T
    return (grid[x,z]*(1-u[:,None])+grid[x+1,z]*u[:,None])*(1-v[:,None])+(grid[x,z+1]*(1-u[:,None])+grid[x+1,z+1]*u[:,None])*v[:,None]
adj=correction(bc)
before=np.linalg.norm(shifts[hold],axis=1)
after=np.linalg.norm((shifts-adj[j])[hold],axis=1)
report=dict(anchors=len(i),holdout=int(sum(hold)),before=np.round(np.quantile(before,[.25,.5,.75]),2).tolist(),after=np.round(np.quantile(after,[.25,.5,.75]),2).tolist())
log('offset check',report)
assert np.median(after)<np.median(before)
coords,idx=g.get_coordinates(pp,return_index=True)
pp=g.set_coordinates(pp,coords+adj[idx])
bc+=adj
from heights import sample,estimate,predict,combine
sample_osm,sample_c=sample(bp,pp)
log('sampling',len(sample_osm),len(sample_c))
# Use overlapping observations for the height of an OSM outline ONLY if
# it has no explicit height or floor count. The original file stays intact.
ii,jj=g.STRtree(pp).query(bp,predicate='intersects')
a=g.area(g.intersection(bp[ii],pp[jj]))
score=a/(A[ii]+B[jj]-a)
model=np.zeros(len(bp))
compare={}
for k in np.argsort(score):
    if score[k]<.55:continue
    u,v=ii[k],jj[k]
    a0,flags=osm['blocks'][u][:2]
    if flags&96 and 3<h[v]<260 and 45<a0<=2950:
        compare[int(u)]=[int(osm['blockids'][u]),int(32 if flags&32 else 64),float(a0/10),float(h[v]),str(cls[v]),float(score[k]),float(A[u]),float(ac[u][0]),float(ac[u][1])]
(root/'height-check.json').write_text(json.dumps(list(compare.values())),encoding='utf8')
for k in np.argsort(score):
    if score[k]<.39:continue
    u,v=ii[k],jj[k]
    if not 3<h[v]<260:continue
    model[u]=h[v]
with gzip.open(out/'wuhan.json.gz','rt',encoding='utf8')as f:
    enriched=json.load(f)
assert enriched['blockids']==osm['blockids']
match,method=estimate(osm,bp,model,sample_osm,enriched['blocks3d'],report)
del enriched
report['estimateMatches']=sum(x>0 for x in match)
log('heights matched',report['estimateMatches'])
# Prefer all original geometry and recent road layouts. Keep altered profiles
# along adjacent paths only when a substantial amount of the building remains.
with open(root/'exclusion.dat','rb') as f:lake,site,major=pickle.load(f)
arena=g.box(*osm['bounds']).buffer(-2)
ok=g.contains(arena,pp)&(B>47)&(B<58500)
ok[jj[(a/B[jj]>.104)|(score>.08)]]=False
ok[j]=False
# A few older low-rise blocks on the plaza between the mall and Wuluo
# Rd. predate the 2022 redevelopment. Keep the current OSM footprints.
forecourt=g.Polygon([(4161,1846),(4485,1961),(4478,2049),(4193,1952),(4149,1914)])
# Place-of-worship grounds have detailed, more recent OSM outbuildings.
enclosures=[g.Polygon([(4307,1551),(4444,1543),(4480,1600),(4419,1661),(4411,1749),(4382,1835),(4328,1823),(4292,1750),(4281,1635)])]
custom=g.union_all([site,major,forecourt,*enclosures])
g.prepare(custom);g.prepare(lake)
ok[g.intersects(custom,pp)]=False
ok[g.intersects(lake,pp)]=False
idx=np.where(ok)[0]
log('after overlap removal',len(idx))
# Real sports grounds and labelled paved squares are protected.
fields=[g.Polygon(np.reshape(r[1][0],(-1,2))*.5)for r in osm['green'] if r[0] in (4,6) and len(r[1][0])>5]
fields=g.make_valid(np.asarray(fields))
fields=fields[g.area(fields)<36500]
pieces=[];w=[]
details=json.loads(gzip.decompress((root/'city-v3.json.gz').read_bytes()))
for roadidx,(road,rule) in enumerate(zip(osm['roads'],osm['rules'])):
    k,_,dm,f=road[:4]
    if k==8 and not f&2:continue
    line=g.LineString(np.reshape(road[4:],(-1,2))*.5)
    if line.length<1:continue
    if rule&4:
        from shapely.ops import substring
        # Only outer portal aprons displace surface buildings. The main
        # alignment, including underground merges, may pass below buildings.
        entry,exit=details['bores'][str(roadidx)][:2]
        for lo,hi in [(0,89)]*entry+[(line.length-89,line.length)]*exit:
            pieces.append(substring(line,lo,hi))
            w.append(dm*.05+.65)
    else:
        pieces.append(line)
        w.append(1.25 if k==7 and not rule&48 else dm*.05+(1.7 if k<=4 else .8))
corridors=g.buffer(pieces,w,quad_segs=2,cap_style='round',join_style='bevel')
taken=np.concatenate((corridors,fields,bp))
tree=g.STRtree(taken)
p=g.simplify(pp[idx],1.06)
u,v=tree.query(p,predicate='intersects')
log('clipping',len(u),'intersections',len(np.unique(u)),'footprints')
# Each round clips at most once per polygon. Do not discard all buildings
# near a road just because one corner intersects the pavement.
ix=np.argsort(u)
u=u[ix];v=v[ix]
uniq,off,cnt=np.unique(u,return_index=True,return_counts=True)
for s in range(min(max(cnt),28)):
    q=cnt>s
    r=uniq[q]
    p[r]=g.difference(p[r],taken[v[off[q]+s]])
p2,j0=g.get_parts(p,return_index=True)
size=g.area(p2)
usable=(size>=46)&(size>.49*B[idx[j0]])&(g.get_type_id(p2)==3)
p=p2[usable]
idx=idx[j0[usable]]
p=g.simplify(p,.68)
p=g.set_precision(p,.5)
ok=g.is_valid(p)&(g.area(p)>45)&(g.get_type_id(p)==3)&(g.length(p)**2/g.area(p)<126)
p=p[ok];idx=idx[ok]
log('surviving',len(p),'vertices',sum(g.get_num_coordinates(p)))
# CBMF's functional classification controls facade style, not the presence
# or name of an actual current business.
def style(c,x,z,height,area):
    if c=='Industrial':return 5
    if c in ('Medical','Education','Government','Public'):return 2
    if c=='Commercial':return 8 if height>57 else 3 if height>15 else 2
    if height>29:return 1
    if area<95 and height<7:return 6
    if height<20 and ((-3200<x<1900 and -7100<z<-2400) or (-200<x<1950 and -1700<z<1650) or (-3870<x<-1300 and -1000<z<835)):return 4
    return 0
# On supplemental residential polygons use the joint estimate only where
# the raster and footprint model supply independent height signals.
cn,good=predict(sample_c,B)
combo=combine(h,cn,sample_c,good&(B>=235)&(np.asarray(cls)=='Residential'))
blocks=[]
combined=0
co,idxxy=g.get_coordinates(g.get_exterior_ring(p),return_index=True)
nn=np.bincount(idxxy)
co=np.rint(2*co).astype(int).ravel()
k=0
for pos,v in enumerate(idx):
    end=k+int(nn[pos])*2
    pts=co[k:end-2].tolist()
    k=end
    hi=combo[v]
    if len(pts)<6:continue
    bit=128
    if not 2.8<=hi<=310:hi=6.5 if B[v]<200 else 14;bit=0
    if bit and abs(h[v]-hi)>.05:bit|=256;combined+=1
    typ=style(cls[v],*bc[v],hi,B[v])
    blocks.append([round(hi*10),typ|bit,*pts])
report['additional']=len(blocks)
report['additionalBlends']=combined
credit='CBMF: the building main function dataset of China · Yue Zheng et al. · https://doi.org/10.5281/zenodo.18595960 · CC BY 4.0 · https://creativecommons.org/licenses/by/4.0/ · Heights estimated using 3D-GloBFP · https://doi.org/10.5281/zenodo.11397014'
credit+=' · CNBH-10m (2020), Wanben Wu, https://doi.org/10.5281/zenodo.7824061 · CC BY 4.0 · Local height aggregation and calibration'
res=dict(credit=credit,method=method,changes='Hubei subset, reprojection, local registration, duplicate removal, clipping, simplification, height and facade classification. Aligned to © OpenStreetMap contributors · ODbL 1.0',report=report,match=match,blocks=blocks)
(out/'fabric.json.gz').write_bytes(gzip.compress(json.dumps(res,separators=(',',':'),ensure_ascii=False).encode(),compresslevel=8,mtime=0))
log('fabric',report,'size',(out/'fabric.json.gz').stat().st_size)
