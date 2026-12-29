import subprocess as sp, numpy as np
from pathlib import Path
f='macau-night.mp4'
args=['ffmpeg','-v','error','-i',f]
def decode(*args2):return sp.run([*args,*args2],check=True,stdout=sp.PIPE).stdout
p=sp.Popen([*args,'-pix_fmt','gray','-f','rawvideo','-'],stdout=sp.PIPE)
delta=[]
for i in range(360):
    frame=np.frombuffer(p.stdout.read(524288),np.uint8).astype('int16')
    assert len(frame)==524288
    if i==0:first=frame
    else:delta.append(abs(frame-prev).mean())
    prev=frame
assert not p.stdout.read(1) and not p.wait()
delta.append(abs(first-prev).mean())
print('delta luma median / peak / seam / 358-359 / 0-1',np.median(delta),max(delta),delta[-1],delta[-2],delta[0])
print('max change after frame',np.argmax(delta))
Path('stills').mkdir(exist_ok=True)
for i in [0,90,180,270,359]:
    decode('-y','-vf',f'select=eq(n\\,{i})','-frames:v','1',f'stills/{i:03}.png' if i!=359 else 'audit/end.png')
decode('-y','-vf','select=lte(n\\,4)+gte(n\\,355),scale=410:205,tile=2x5','-frames:v','1','audit/join.png')
print('moov before mdat',Path(f).read_bytes().index(b'moov')<Path(f).read_bytes().index(b'mdat'))
