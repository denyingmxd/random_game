"""Public motor roads included as grade-separated tunnels.

Widths use tag values when possible. The longitudinal profiles are for consistent
game physics. They are not civil engineering data or surveyed elevations.
"""
import math, heapq, collections
import shapely as g
from shapely.ops import substring
import numpy as np

# Families with internal branch points are solved as one connected system.
# The first row in each group controls the fallback name and maximum simulated
# depth below the local datum, in metres. Widths are per carriageway.
families = [
    ('武汉长江隧道', 33., 7.8, (264411350,426933532,104683962,104683955,104683970,172889387,172889405,426933533)),
    ('武汉长江公铁隧道', 39., 7.7, (613419295,613420306,613438219,629352647,629352648,629352650,629352653,629352659,629358801,629739861,629739864,629739868,629739872)),
    ('东湖隧道', 17., 6.4, (388433250,425879115,425879120,425879122,425879126,425879127,425879128,425879130)),
    ('黄鹤楼隧道', 12., 10.5, (978034078,978034079)),
    ('水果湖隧道', 10., 10.5, (103942908,456199552)),
    ('中山路隧道', 8., 7.6, (105568769,105568779)),
    ('首义隧道', 7.2, 10.7, (105570461,105570466)),
    ('八一路下穿通道', 7.2, 10.7, (243164211,243164213)),
    ('光谷鲁磨路通道', 8., 10.4, (727358034,727358035)),
    ('光谷珞喻路通道', 15.4, 10.4, (779744296,779744300)),
    ('梨园地下通道', 9., 10.6, (122747055,158418643)),
    ('二环线', 8., 10.4, (158418642,158418647)),
    ('文荟街地下通道', 7.8, 7.3, (779834467,779834474)),
    ('江城大道', 7.3, 10.5, (99321028,103416510)),
    ('金墩路通道', 7., 7.3, (188708129,481239395)),
    ('银墩街', 7., 7.3, (481239368,481239377)),
    ('光谷一路', 7.7, 10.4, (233602180,233602181)),
    ('中南路', 7., 7.2, (99447181,99447203)),
    ('国博大道', 7.3, 10.4, (145511260,145511267)),
    ('园博园西路', 7.5, 7.4, (582512789,755372007)),
    ('团山隧道', 8.1, 10.5, (388433252,425879628,425879869,425879871)),
    ('喻家湖路', 7., 7.5, (425879761,)),
    ('花城大道', 12., 9.2, (239791143,239791144,239791145,239791146,239791149,239791151,239791156,239791158,239791160,239791162,239791163,239791164,239791165,239791166,457990999,736415569)),
    ('新华路通道', 7., 7.2, (188708130,188708131)),
    ('梅子山通道', 7.4, 7.4, (733463839,733463842)),
    ('三青路', 8.1, 7.1, (825208444,825208445)),
    ('武汉理工大学南湖地下通道', 7.2, 7.25, (779834478,)),
    ('三环线', 8., 10.5, (880786292,880786293)),
    ('晴川大道', 8., 8.6, (651052958,651052960,651052962,651052963)),
    ('知音大道', 7.9, 7.3, (533895303,)),
]
bores={sid:(nm,depth,w,j) for j,(nm,depth,w,ids) in enumerate(families) for sid in ids}

# Lower the last (or first) 94 m of the approach before the shoreline.
# The split retains the source way id and all original junctions.
aprons = {388433255:-94,425879116:94,425879123:94,425879121:-94,425879124:-94,425879125:94}
bores.update({i:('东湖隧道',17.,10.8 if i in (388433255,425879116) else 6.4,2) for i in aprons})

def solve(db, line, put, ramps):
    """Dijkstra distances from portals along all tunnel branches.

    At an exit the side bore and main tube share one physics elevation.
    Endpoints that merely join two underground ways never receive a portal.
    """
    tracks={}
    roads,ids=db['roads'],db['wayids']
    pieces={}
    degree=collections.Counter()
    height={}
    graph=collections.defaultdict(list)
    # Store metrical samples keyed by joint coordinates and internal road id.
    for i,uid in enumerate(ids):
        if uid not in bores or not db['rules'][i]&4:continue
        s=line(i); pts=list(s.coords); L=s.length
        nm,deep,w,fam=bores[uid]
        path=[]
        distance=0.
        last=None
        for j,(u,v) in enumerate(zip(pts,pts[1:])):
            span=math.dist(u,v)
            count=max(1,math.ceil(span/7))
            if j==0:
                last=(*u,fam);path.append((0.,last))
            for k in range(1,count+1):
                p=(*v,fam) if k==count else (i,len(path),-1)
                graph[last].append((p,span/count))
                graph[p].append((last,span/count))
                distance+=span/count
                path.append((distance,p))
                last=p
        for d,q in path:degree[q]+=1
        pieces[i]=path
    real={k:len(v) for k,v in graph.items()}
    from tubejoints import blend_forks
    blend_forks(db,pieces,graph,line,bores)
    queue=[]
    for u,children in graph.items():
        # There are no blind stubs in these selected groups.
        if len(children)==1:
            height[u]=0
            heapq.heappush(queue,(0,u))
    while queue:
        value,u=heapq.heappop(queue)
        if value>height[u]:continue
        for v,cost in graph[u]:
            if height.get(v,1e12)>value+cost:
                height[v]=value+cost
                heapq.heappush(queue,(value+cost,v))
    def depth(d,limit):
        if d<12:return d*.04
        if fam==2:return min(limit,.48+(d-12)*.085) if d<136 else min(limit,11.02+(d-136)*.038)
        if d<81:return .48+(d-12)*.09
        if d<96:return 6.69+(d-81)*.027
        return min(limit,7.095+(d-96)*.037)
    for i,seq in pieces.items():
        s=line(i);L=s.length;w=roads[i][2]/10
        nm,deep,_,fam=bores[ids[i]]
        enter=len(graph[seq[0][1]])==1
        leave=len(graph[seq[-1][1]])==1
        nodes=[(d,-min(deep,depth(height[u],deep))) for d,u in seq]
        # Older two cut-and-cover pairs keep their existing approach slope.
        if fam==3:
            # 978034078 runs northbound from Zhangzhidong Rd on the lower
            # deck. Speeds, grades and slab depth are simulation parameters.
            if ids[i]==978034078:
                nodes=[(0.,0.),(12.,-.48),(81.,-6.8),(204.,-14.2),(308.,-18.6),(L-310.,-18.6),(L-156.,-10.2),(L-81.,-6.8),(L-12.,-.48),(L,0.)]
            else:
                nodes=[(0.,0.),(12.,-.48),(81.,-6.7),(287.,-11.7),(L-285.,-11.7),(L-81.,-6.7),(L-12.,-.48),(L,0.)]
        elif fam==7:
            # The mapped two 631 m ways under Hanlin Square are mostly
            # covered. Put the approach slopes in the adjoining carriageways
            # to approximate the reported 825 m total and 596 m covered.
            east=ids[i]==243164211
            west_ind=ids.index(1572116352 if east else 243164212)
            east_ind=ids.index(243164215 if east else 243164210)
            cut=(L-596.)*.5
            west_len=line(west_ind).length
            east_len=825.-L-west_len
            for j,d,down in [(west_ind,west_len,east),(east_ind,east_len,not east)]:
                curve=line(j)
                full=curve.length
                assert abs(d-full)<.01 or d<full
                # Simulated gradient, continuous across the shared node.
                trans=6.9*(d-4)/(d+cut-4)
                a=[(0,0),(8,-trans*4/(d-4)),(d,-trans)]
                if d<full-.1:a=[(0,0)]+[(full-d+x,y)for x,y in a]
                if not down:a=[(full-x,y)for x,y in reversed(a)]
                put(j,a)
                db.setdefault('bayiRamps',{})[j]=[round(d*10),int(down)]
                db['rules'][j]|=2
                shape=substring(curve,full-d,full) if down else substring(curve,0,d)
                ramps.append(shape.buffer(roads[j][2]*.05+.135,cap_style='flat',join_style='round'))
            approach_depth=lambda d:-6.9*(d-4)/(d+cut-4)
            a,b=approach_depth(west_len),approach_depth(east_len)
            if not east:a,b=b,a
            nodes=[(0,a),(cut,-6.9),(cut+16,-7.2),(L-cut-16,-7.2),(L-cut,-6.9),(L,b)]
        elif fam==6:
            nodes=[(0,0),(12,-.48),(77,-6.52),(96,-7.2),(L-96,-7.2),(L-77,-6.52),(L-12,-.48),(L,0)]
        else:
            nodes=list(g.LineString(nodes).simplify(.034).coords)
        put(i,nodes)
        at=[round(d*10)for d,u in seq if real[u]>2]
        # Each side arm will receive an opening in its shared wall.
        tracks[i]=[int(enter),int(leave),fam,*at]
        join=cut+.15 if fam==7 else 85
        for start,end in [(0,join)]*int(enter)+[(L-join,L)]*int(leave):
            assert end>start and start>=0 and end<=L
            ramps.append(substring(s,start,end).buffer(w/2+.12,cap_style='flat',join_style='round'))
    db['bores']=tracks
    assert set(bores)=={ids[i]for i in pieces},set(bores)-{ids[i]for i in pieces}
    print('Motor tunnels',len(tracks),'portals',sum(r[0]+r[1] for r in tracks.values()),
          'road length',round(sum(line(i).length for i in tracks)))
