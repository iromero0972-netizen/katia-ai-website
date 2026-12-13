"""Compile ROS-Industrial link meshes to indexed, crease-aware vertex buffers.
Pass the directory containing visual/base_link.stl, link_1.stl ... link_6.stl.
Sources and redistribution terms are in assets/arm/.
"""
from pathlib import Path
from collections import defaultdict
import math,struct,sys

def dot(a,b):
    return sum(x*y for x,y in zip(a,b))

def normal(v):
    n=math.sqrt(dot(v,v)) or 1
    return tuple(x/n for x in v)

def encode(file):
    faces=[]
    neighbours=defaultdict(list)
    for values in struct.iter_unpack('<12fH',file.read_bytes()[84:]):
        a,b,c=[tuple(round(j,6) for j in values[i:i+3]) for i in (3,6,9)]
        u=[x-y for x,y in zip(b,a)]
        v=[x-y for x,y in zip(c,a)]
        n=normal(tuple(u[i-2]*v[i-1]-u[i-1]*v[i-2] for i in range(3)))
        if not any(n):continue
        for p in (a,b,c):
            neighbours[p].append(n)
            faces.append((p,n))
    verts={}
    ids=[]
    for p,n in faces:
        adjacent=[other for other in neighbours[p] if dot(n,other)>.848]
        smooth=normal(tuple(map(sum,zip(*adjacent))))
        key=struct.pack('<3f3h',*p,*(round(32767*x) for x in smooth))
        ids.append(verts.setdefault(key,len(verts)))
    return struct.pack('<II',len(verts),len(ids))+b''.join(verts)+struct.pack(f'<{len(ids)}H',*ids)

dst=Path(__file__).resolve().parents[1]/'assets/arm/axis.bin'
dst.write_bytes(b''.join(encode(Path(sys.argv[1])/(name+'.stl')) for name in ['base_link']+['link_'+str(i) for i in range(1,7)]))
