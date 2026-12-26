import os,pickle,json,math,collections
P=pickle.load(open('polys.pkl','rb')); vis=dict(json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','visible.json'))))
names={r['id'][-6:]:r['name'] for r in pickle.load(open('bldg.pkl','rb'))}
walls=collections.defaultdict(list)
for i,(s,ctx,ring,n,a,rid,full) in enumerate(P):
    if vis.get(i,0)<8 or abs(n[2])>.5: continue
    l=math.hypot(n[0],n[1]); nx,ny=n[0]/l,n[1]/l
    # turned to face the square
    cx=sum(q[0] for q in ring)/len(ring); cy=sum(q[1] for q in ring)/len(ring)
    if nx*(0-cx)+ny*(-10-cy)<0: nx,ny=-nx,-ny
    walls[s].append((i,nx,ny,nx*cx+ny*cy,ring,vis[i],ctx))
out=[]
for s,L in walls.items():
    L.sort(key=lambda w:-w[5]); C=[]
    for w in L:
        for c in C:
            if c['n'][0]*w[1]+c['n'][1]*w[2]>.985 and abs(c['d']-w[3])<1.3: c['m'].append(w); break
        else: C.append({'n':(w[1],w[2]),'d':w[3],'m':[w]})
    for c in C:
        nx,ny=c['n']; tx,ty=-ny,nx  # along the wall, to the right when you look at it
        us=[q[0]*tx+q[1]*ty for w in c['m'] for q in w[4]]; hs=[q[2] for w in c['m'] for q in w[4]]
        out.append({'b':s,'name':names[s],'n':[round(nx,4),round(ny,4)],'d':round(c['d'],3),'u':[round(min(us),2),round(max(us),2)],'h':[round(min(hs),2),round(max(hs),2)],'px':sum(w[5] for w in c['m']),'polys':[w[0] for w in c['m']],'ctx':sorted({w[6][:8] for w in c['m']})})
out.sort(key=lambda c:-c['px']); json.dump(out,open('planes.json','w'))
print(len(out))
for k,c in enumerate(out[:70]): print(k,c['b'],(c['name'] or '')[:10],'n',c['n'],'L',round(c['u'][1]-c['u'][0],1),'h',c['h'],'px',c['px'],len(c['polys']),c['ctx'])
