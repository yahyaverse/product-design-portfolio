import sys,os,pickle,json,struct,math; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from tri import ears,normal
b=pickle.load(open('bldg.pkl','rb')); uv=pickle.load(open('uv.pkl','rb'))
P=[]; v=[]; H=(-5,-7)
for r in b:
    if r['d']>420: continue
    s=r['id'][-6:]
    for g in r['geo']:
        if g[0] not in('lod2MultiSurface','lod2Geometry') or g[1]=='GroundSurface': continue
        for ring,_,rid in g[2]:
            n,a=normal(ring)
            if not n: continue
            i=len(P); P.append((s,g[1],[(q[0],q[1],q[2]-15.2) for q in ring],n,a,rid,r['id']))
            for t in ears(ring):
                for j in t: v+=[ring[j][0],ring[j][1],ring[j][2]-15.2,float(i)]
pickle.dump(P,open('polys.pkl','wb')); open('view/ids.bin','wb').write(struct.pack(f'<{len(v)}f',*v)); print(len(P),len(v)//12,'triangles')
