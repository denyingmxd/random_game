"""Flag cycle links, foot-only portions and explicit cycle direction tags.
Stored separately from car rules so pedestrian and bus graphs do not change.
"""
from collections import Counter

def build(city,raw):
    ways={}
    summary=Counter()
    visible=set(city['wayids'])
    for i,t,_ in raw['ways']:
        if i not in visible:continue
        hw=t.get('highway')
        if not hw:continue
        b=t.get('bicycle')
        lanes=[v for k,v in t.items() if k=='cycleway' or k.startswith('cycleway:') and k.count(':')==1]
        desc=b in ('designated','permissive','yes','official')
        flag=0
        if hw=='cycleway' or b in ('designated','official') or any(v in ('lane','track','opposite_lane','opposite_track') for v in lanes):flag|=1
        elif desc or 'shared_lane' in lanes:flag|=2
        if b in ('no','dismount','private','use_sidepath') or hw in ('steps','motorway','motorway_link') or hw=='pedestrian' and not desc:flag|=4
        if t.get('oneway:bicycle')=='no' or any(v.startswith('opposite') for v in lanes):flag|=8
        if t.get('oneway:bicycle') in ('yes','1'):flag|=16
        if t.get('oneway:bicycle')=='-1':flag|=32
        if hw=='cycleway':flag|=64
        if flag:
            ways[i]=flag
            summary[flag]+=1
    city['cycles']=ways
    print('Cycle flags',len(ways),'bike links',sum(v&1>0 for v in ways.values()),'cycleways',sum(v&64>0 for v in ways.values()),'walk bike',sum(v&4>0 for v in ways.values()))
