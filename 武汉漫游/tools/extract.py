"""Select public OSM features for Wuhan. Run with the path to Hubei's PBF.
Intermediate files stay outside the game. Source data © OpenStreetMap contributors, ODbL.
"""
import sys, os, time, collections, pathlib, math, pickle
import osmium as osm
import shapely as g
from shapely.geometry import box
from shapely.ops import transform

folder = pathlib.Path(os.environ.get("WH_TEMP", os.getcwd()))
x0,y0 = 114.29,30.55
scaleX,scaleZ = 95950.,110866.
def project(x,y):
    return ((x-x0)*scaleX,(y0-y)*scaleZ)

def extract(pbf):
    start=time.time()
    db = osm.FileProcessor(str(pbf)).with_locations("flex_mem").with_areas()
    stamp = db.header.get("osmosis_replication_timestamp")
    # working bounds include extra context beyond playable area
    area=box(114.125,30.418,114.49,30.716)
    g.prepare(area)
    factory=osm.geom.WKBFactory()
    conf = 'name name:zh name:zh-Hans name:en ref local_ref alt_name short_name leisure landuse natural highway railway building building:part building:levels height roof:shape roof:height building:colour amenity water waterway tourism historic sport bridge tunnel layer lanes lanes:forward lanes:backward oneway junction surface access shop barrier man_made motor_vehicle route width service station public_transport place amenity boat foot'.split()
    # Keep civic names, entrances, lane and transit metadata. Avoid contact data.
    conf += ('name:zh_pinyin alt_name:zh old_name short_name:zh '
             'addr:street addr:housenumber addr:city addr:full entrance exit subway '
             'public_transport highway service destination destination:zh '
             'restriction type colour operator network route_ref brand office healthcare '
             'access:conditional vehicle motorcar bus except footway foot bicycle '
             'sidewalk crossing access:lanes level amenity historic tourism building:use '
             'building:min_level min_height building:material roof:colour').split()
    conf += ('turn:lanes turn:lanes:forward turn:lanes:backward change:lanes maxspeed '
             'destination:lanes destination:ref direction crossing:markings crossing:signals '
             'traffic_signals traffic_signals:direction illuminated lit light_rail '
             'railway:position electrified location tunnel:name cutting embankment '
             'addr:district lanes:psv bus:lanes name:zh-Hant highway:class '
             'building:levels:underground roof:levels roof:material railway:track_ref').split()
    tags = set(conf) | {"parking", "parking:levels"}
    rels = []
    waynodes = {}
    with_ref = set()
    ways = []
    polys = []
    pts = []
    lost=collections.Counter()
    def subset(t):
        return {p.k:p.v for p in t if p.k in tags}
    def inrange(p):
        return p.valid() and 114.125<=p.lon<=114.49 and 30.418<=p.lat<=30.716
    for obj in db:
        if obj.is_node():
            if len(obj.tags)==0 or not inrange(obj.location):continue
            t=subset(obj.tags)
            if t and any(k in t for k in ('name','tourism','historic','leisure','amenity','railway','highway','natural','place','public_transport','shop','name:zh','entrance','barrier','healthcare','office','addr:street')):
                pts.append((obj.id,t,project(obj.location.lon,obj.location.lat)))
        elif obj.is_way():
            if not len(obj.tags) or not len(obj.nodes):continue
            t=obj.tags
            if not any(k in t for k in ('highway','railway','waterway','bridge','man_made','route','barrier')):continue
            if not (inrange(obj.nodes[0].location) or inrange(obj.nodes[-1].location) or (len(obj.nodes)>3 and inrange(obj.nodes[len(obj.nodes)//2].location))):continue
            try:
                line = [project(n.lon,n.lat) for n in obj.nodes]
                if len(line)>1:
                    ways.append((obj.id,subset(t),line))
                    if 'highway' in t or 'railway' in t:
                        waynodes[obj.id]=[n.ref for n in obj.nodes]
                        with_ref.add(obj.id)
            except Exception:lost['ways']+=1
        elif obj.is_relation():
            if (obj.tags.get('type')=='restriction' or obj.tags.get('route') in ('subway','light_rail','tram')
                    or obj.tags.get('public_transport')=='stop_area' or obj.tags.get('route')=='bus'):
                members=[(m.type,m.ref,m.role) for m in obj.members if m.type in ('w','n')]
                rels.append((obj.id,subset(obj.tags),members))
        elif obj.is_area():
            t=obj.tags
            if not any(k in t for k in ('highway','building','leisure','landuse','water','natural','waterway','man_made','building:part','amenity','tourism','historic','railway','sport','bridge','healthcare','office','shop','place')):continue
            if obj.from_way():
                try:
                    ring=next(iter(obj.outer_rings()))
                    if not(inrange(ring[0].location) or inrange(ring[len(ring)//2].location)):continue
                except Exception:pass
            try:
                geom=g.from_wkb(factory.create_multipolygon(obj))
                if not area.intersects(geom):continue
                geom=g.affinity.affine_transform(geom,[scaleX,0,0,-scaleZ,-x0*scaleX,y0*scaleZ])
                if not geom.is_valid: geom=g.make_valid(geom)
                for p in g.get_parts(geom):
                    if p.geom_type=='Polygon' and p.area>2:
                        polys.append((obj.id,subset(t),p))
            except Exception as err:
                lost[str(err)[:80]]+=1
    local_nodes={p[0] for p in pts}
    rels=[r for r in rels if any((m[0]=='w' and m[1] in with_ref) or
          (m[0]=='n' and m[1] in local_nodes) for m in r[2])]
    dataset=dict(points=pts,areas=polys,ways=ways,stamp=stamp,relations=rels)
    for k,v in dataset.items():
        if k!='stamp':print(k,len(v),collections.Counter(p for _,t,_ in v for p in t).most_common(20))
    dataset['waynodes']=waynodes
    print("Skipped",lost.most_common(4),stamp,"seconds",round(time.time()-start))
    with open(folder/'urban-v3.dat','wb') as f:pickle.dump(dataset,f,protocol=5)

def load():
    with open(folder/'urban-v3.dat','rb') as f:return pickle.load(f)
if __name__=="__main__":
    extract(pathlib.Path(sys.argv[1]) if len(sys.argv)>1 else folder/'hubei.osm.pbf')
