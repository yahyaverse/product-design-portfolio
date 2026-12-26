import math
def normal(r):
    n=[0,0,0]
    for a,b in zip(r,r[1:]+r[:1]):
        n[0]+=(a[1]-b[1])*(a[2]+b[2]); n[1]+=(a[2]-b[2])*(a[0]+b[0]); n[2]+=(a[0]-b[0])*(a[1]+b[1])
    l=math.sqrt(sum(v*v for v in n)); return [v/l for v in n] if l>1e-9 else None, l/2
def ears(r):
    """indices of triangles of a flat ring of 3D points"""
    n,ar=normal(r)
    if not n: return []
    k=max(range(3),key=lambda i:abs(n[i])); u,v=[(1,2),(2,0),(0,1)][k]
    s=1 if n[k]>0 else -1
    P=[(q[u]*s,q[v]) for q in r]; I=list(range(len(P))); out=[]
    cr=lambda a,b,c:(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
    guard=0
    while len(I)>3 and guard<4000:
        guard+=1; done=False
        for i in range(len(I)):
            a,b,c=I[i-1],I[i],I[(i+1)%len(I)]
            if cr(P[a],P[b],P[c])<=1e-9: continue
            if any(cr(P[a],P[b],P[q])>=-1e-9 and cr(P[b],P[c],P[q])>=-1e-9 and cr(P[c],P[a],P[q])>=-1e-9 and P[q] not in(P[a],P[b],P[c]) for q in I if q not in(a,b,c)): continue
            out.append((a,b,c)); I.pop(i); done=True; break
        if not done:
            # drop a flat corner
            j=min(range(len(I)),key=lambda i:abs(cr(P[I[i-1]],P[I[i]],P[I[(i+1)%len(I)]]))); I.pop(j)
    if len(I)==3: out.append(tuple(I))
    return out
