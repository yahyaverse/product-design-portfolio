import sys,os,pickle,struct,array,math; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from tri import ears
P=pickle.load(open('polys.pkl','rb')); f=array.array('f'); n=0
for i,p in enumerate(P):
    ring=p[2]
    if min(math.hypot(q[0],q[1]) for q in ring)>420: continue
    try: t=ears(ring)
    except Exception: continue
    for a in t:
        for j in a: f.extend((ring[j][0],ring[j][1],ring[j][2],float(i)))
        n+=1
f.tofile(open('view/tris.bin','wb')); print(n,len(P))
