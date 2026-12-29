"""Bus routes from OSM. Order is taken from directional relations, never
inferred by drawing straight lines between stops. The original platform
node IDs and positions are retained separately from the vehicle path.
"""
import collections
import math
import re
import shapely as sh
import numpy as np
from spans import pairs

def title(t):
    return (t.get('name:zh-Hans') or t.get('name:zh') or t.get('name') or '').split(';')[0].translate(
        str.maketrans('漢鐵團橋龍陽','汉铁团桥龙阳'))

def assemble(raw,city,debug=False):
    angles=collections.defaultdict(list)
    nodes={n:(title(t),pt) for n,t,pt in raw['points']}
    rels=[(i,t,m) for i,t,m in raw['relations'] if t.get('route')=='bus']
    used={id for i,t,m in rels for k,id,l in m if k=='w'}
    used.update([1442751123,1442753305])
    ways={i:(t,l) for i,t,l in raw['ways'] if i in used}
    coord={}
    ids=collections.defaultdict(list)
    bridge={}
    for j,(i,r) in enumerate(zip(city['wayids'],city['roads'])):
        if i not in used and not r[3]&24:continue
        c=[(u/2,v/2) for u,v in zip(r[4::2],r[5::2])]
        if len(c)<2:continue
        coord[j+1]=c
        if r[3]&16:
            b=r[3]>>6
            for alias in pairs[b][1:3]:bridge[alias]=j+1
            # Lower Yangsigang lanes retain their own signed way IDs.
        if i and (r[0]<6 or i in (1572116368,1572116369,1572116370)):ids[i].append(j+1)
    x,z,X,Z=city['bounds']
    def within(p):return x+26<=p[0]<=X-26 and z+26<=p[1]<=Z-26
    def piece(v):
        a=coord[v] if v>0 else coord[-v][::-1]
        if rel==12714981 and v<0 and city['wayids'][-v-1]==1592152078:
            a=a[a.index((5183.,8198.5)):]
        return a

    # Orient adjacent ways jointly. Two-way streets may point away from
    # the bus. Service turnarounds and loops cannot use a single compass sign.
    def align(refs):
        best={1:(0.,None,[])}
        for k in refs:
            if k not in ways:continue
            t,l=ways[k]
            candidates={}
            for sign in [1,-1]:
                backward=t.get('oneway')=='-1'
                single=backward or t.get('oneway') in ('yes','1','true')
                start,end=(l[0],l[-1]) if sign>0 else (l[-1],l[0])
                options=[(score+min(210,math.dist(start,last)) if last else score,order)
                         for score,last,order in best.values()]
                value,order=min(options)
                if single and (sign==1)==backward:value+=4 if rel in (19078879,19078878,19078877,12714981) else 50
                candidates[sign]=(value,end,order+[(k,sign)])
            best=candidates
        return min(best.values(),key=lambda q:q[0])[-1]

    def expand(k,d):
        info,c=ways[k]
        if d<0:c=c[::-1]
        if k in bridge:
            j=bridge[k]
            if math.dist(coord[j][0],c[0])>math.dist(coord[j][-1],c[0]):j*=-1
            return [j]
        reverse=(info.get('oneway')=='-1')!=(d<0)
        seq=[-j if reverse else j for j in ids[k]]
        if len(seq)>1:
            # An approach can be split by a tunnel portal or city limits.
            s=sh.LineString(c)
            seq.sort(key=lambda j:s.project(sh.Point(piece(j)[0])))
        return seq

    def join(chain):
        groups=[]
        current=[]
        prev=None
        for i in chain:
            r=city['roads'][abs(i)-1]
            c=piece(i)
            a,b=c[0],c[-1]
            if prev:
                gap=math.dist(a,prev)
                if gap>.51 and (r[3]&16 or city['roads'][abs(current[-1])-1][3]&16) and gap<450:
                    # The custom bridge is drawn at the centre of the two
                    # carriageways and may include a longer approach ramp.
                    short=next((j for j in coord if city['roads'][j-1][3]&8 and
                        {coord[j][0],coord[j][-1]}=={a,prev}),None)
                    if short:
                        current.append(short if coord[short][0]==prev else -short)
                        gap=0
                    elif rel==21843863:
                        # Routes referencing the original, shorter end of the
                        # span are spliced to the nearest point on the ramp
                        # in the simulation before a bus is placed on it.
                        gap=0
                if gap<=16 and rel in (19078877,19078878,12714981):gap=0
                if gap>6.5:
                    if debug:angles['gaps'].append((rel,round(gap),current[-1],i))
                    groups.append(current)
                    current=[]
            current.append(i)
            prev=b
        if current:groups.append(current)
        return groups

    def match(stops,chain):
        # Longest monotonically ordered chain of close platform projections.
        # At a loop or out-and-back a stop may be visited twice.
        coords=[piece(chain[0])[0]]
        for j in chain:
            a=piece(j)
            coords.extend(a[1:] if coords[-1]==a[0] else a)
        a=np.array(coords)
        ab=np.diff(a,axis=0)
        dist=np.linalg.norm(ab,axis=1)
        D=np.r_[0.,np.cumsum(dist)]
        states=[(0.,-1e5,[])]
        for u in stops:
            if not u or u not in nodes:continue
            nm,p=nodes[u]
            if not nm or not within(p):continue
            f=np.clip(np.einsum('ij,ij->i',p-a[:-1],ab)/np.maximum(.0001,dist**2),0,1)
            err=np.linalg.norm(a[:-1]+f[:,None]*ab-p,axis=1)
            along=f*dist+D[:-1]
            add=[]
            candidates=[]
            for j in err.argsort():
                if err[j]>79:break
                s=float(along[j])
                if any(abs(s-pos)<42 for pos in candidates):continue
                candidates.append(s)
                score,prev,order=max((q for q in states if s-q[1]>18),key=lambda q:q[0])
                add.append((score+125-err[j],s,order+[(u,round(s),round(err[j],1))]))
                if len(add)>=5:break
            states.extend(add)
        return max(states,key=lambda q:q[0])[-1],round(D[-1])

    platforms={}
    routes=[]
    dropped=0
    for rel,t,m in rels:
        ref=t.get('ref','')
        if '武汉大学校园巴士' in title(t):
            ref='武大'+re.search(r'[0-9]+',title(t))[0]
        elif t.get('network')=='华农校车':ref='华农'+ref
        if not re.fullmatch(r'(华农|武大|K)?[0-9]+',ref):continue
        stops=[u for k,u,l in m if k=='n' and (l.startswith('platform') or l=='stop')]
        if not stops:continue
        inside=[u for u in stops if u in nodes and within(nodes[u][1])]
        if len(inside)<3:continue
        walk=[u for k,u,r in m if k=='w' and r in ('','line')]
        # Some campus relations list circular ways starting at another
        # stop, omit the shared return stretch or give the spur only once.
        # Reconstruct these from local road segments. Stops stay in OSM order.
        if rel==19078880:walk=walk[7:]+walk[:7]
        if rel==19078879:
            cut=walk.index(673284749)
            walk=walk[:cut]+[273990968,1442751123,1442753305,104372389]+walk[cut:]+[1383475010]
        if rel==19078878:walk=walk[8:]+walk[:8]
        if rel==12714981:
            walk=walk[:6]+[943191005,943191012,943191011,943191011,943191012]+walk[8:11]+[913470206,1592152078,98582999,98582983]
        order=align(walk)
        spans=[j for k,d in order for j in expand(k,d)]
        best=[]
        for group in join(spans):
            points,length=match(stops,group)
            if len(points)>len(best):
                best=points
                road=group
                L=length
        full=len(best)==len(stops)
        omitted=len(inside)-len(best)
        dropped+=omitted
        if debug and (omitted or ref in ['413','703','武大1','武大2']):
            print(ref,rel,len(stops),len(inside),len(best),[nodes[v][0] for v in inside if v not in {b[0] for b in best}][:5])
        if len(best)<3:continue
        parts=[]
        for u,s,e in best:
            if u not in platforms:
                nm,(xx,zz)=nodes[u]
                platforms[u]=[len(platforms),u,nm,round(xx*10),round(zz*10)]
            parts.extend([platforms[u][0],s])
        routes.append([rel,ref,int(full),L,road,parts])
    if debug:
        print('gap distribution',len(angles['gaps']),collections.Counter(i for i,d,x,y in angles['gaps']).most_common(15))
        for i,d,x,y in angles['gaps'][:16]:
            print(i,d,[(city['wayids'][abs(k)-1],city['names'][city['roads'][abs(k)-1][1]]) for k in (x,y)])
    print('Buses',len(routes),'directions',len({r[1] for r in routes}),'lines',sum(r[2] for r in routes),'complete directions',len(platforms),'platforms',sum(len(r[-1])//2 for r in routes),'calls. Unmatched',dropped)
    return [[q[1:] for q in platforms.values()],routes]

def build(city,raw):
    city['busways']=assemble(raw,city)

if __name__=='__main__':
    import os,json,gzip
    from extract import load,folder
    db=json.loads(gzip.decompress((folder/'city-v3.json.gz').read_bytes()))
    local=assemble(load(),db,True)
    (folder/'wheels.json').write_text(json.dumps(local,separators=(',',':'),ensure_ascii=False),encoding='utf8')
