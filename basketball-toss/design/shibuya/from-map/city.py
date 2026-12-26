# Everything the painter needs: visible walls with their own flat coordinates, roofs, pavements, crossings.
import sys,os,pickle,json,math,collections,re; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from tri import ears
import xml.etree.ElementTree as ET, parse
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','')
P=pickle.load(open('polys.pkl','rb')); vis=dict(json.load(open(OUT+'visible.json'))); planes=json.load(open('planes.json'))
r=lambda v:round(v,2)
walls=[]; used=set()
joined=0
for k,c in enumerate(planes):
    nx,ny=c['n']; tx,ty=-ny,nx; polys=[]
    for i in c['polys']:
        ring=P[i][2]; used.add(i); t=ears(ring)
        polys.append([[r(q[0]),r(q[1]),r(q[2]),r(q[0]*tx+q[1]*ty-c['u'][0])] for q in ring]+[t])
    walls.append({'k':k,'b':c['b'],'name':c['name'],'n':c['n'],'L':r(c['u'][1]-c['u'][0]),'h':c['h'],'px':c['px'],'polys':polys})
rest=[]
for i,n in vis.items():
    if i in used or n<4: continue
    ring=P[i][2]; m=P[i][3]; l=math.hypot(m[0],m[1]); home=None
    if abs(m[2])<.5:
        for w,c in zip(walls,planes):
            if c['b']!=P[i][0]: continue
            nx,ny=c['n']; s=1 if m[0]*nx+m[1]*ny>0 else -1; us=[q[0]*-ny+q[1]*nx-c['u'][0] for q in ring]; hs=[q[2] for q in ring]
            if abs(m[0]*nx+m[1]*ny)/l>.985 and all(abs(q[0]*nx+q[1]*ny-c['d'])<1.4 for q in ring) and min(us)>-.3 and max(us)<c['u'][1]-c['u'][0]+.3 and min(hs)>c['h'][0]-.6 and max(hs)<c['h'][1]+.6: home=(w,us); break
    if home: home[0]['polys'].append([[r(q[0]),r(q[1]),r(q[2]),r(min(max(u,0),home[0]['L']))] for q,u in zip(ring,home[1])]+[ears(ring)]); joined=globals().get('joined',0)+1; continue
    if n>40: print('new',n,P[i][0],[round(v,2) for v in m],'len',round(max(math.hypot(a[0]-b[0],a[1]-b[1]) for a in ring for b in ring),1),'h',r(min(q[2] for q in ring)),r(max(q[2] for q in ring)),'at',[round(sum(q[k] for q in ring)/len(ring)) for k in(0,1)])
    rest.append([[[r(v) for v in q] for q in ring],ears(ring),P[i][0],[round(v,2) for v in P[i][3]]])
# pavements
G='{http://www.opengis.net/gml}'; t=parse.tag; side=[]
for m in ('53393595','53393596'):
    for ev,el in ET.iterparse(f'plateau/{m}_tran_6697_op.gml',events=('end',)):
        if t(el) in('TrafficArea','AuxiliaryTrafficArea'):
            f=[c.text for c in el if t(c)=='function']
            if f and f[0] in('2000','3000'):
                for c in el:
                    if t(c)=='lod3MultiSurface' or (t(c)=='lod2MultiSurface' and not any(t(x)=='lod3MultiSurface' for x in el)):
                        for ring,_,_ in parse.rings(c):
                            if min(math.hypot(q[0]+20,q[1]-8) for q in ring)<95: side.append([[r(q[0]),r(q[1])] for q in ring])
        elif t(el)=='cityObjectMember': el.clear()
B=json.load(open(OUT+'block.json')); tactile=[w['p'] for w in B['ways'] if w['tags'].get('tactile_paving')=='yes' and max(abs(v) for q in w['p'] for v in q)<90]
json.dump({'walls':walls,'rest':rest,'pavement':side,'tactile':tactile},open(OUT+'city.json','w'),ensure_ascii=False,separators=(',',':'))
print('joined',joined,len(walls),len(rest),len(side),len(tactile),os.path.getsize(OUT+'city.json'))
print(sum(len(p[-1]) for w in walls for p in w['polys'])+sum(len(x[1]) for x in rest),'triangles')
c=collections.Counter(x[2] for x in rest); print(c.most_common(12))
for w in walls:
    if w['b']=='7682d8': print(w['k'],w['n'],w['L'],w['h'],[ (min(q[3] for q in p[:-1]),max(q[3] for q in p[:-1]),max(q[2] for q in p[:-1])) for p in w['polys']])
b=pickle.load(open('bldg.pkl','rb'))
for x in b:
    if x['id'][-6:] in('7682d8','b74164','428981','72973b','731020','2e1580'): print(x['id'][-6:],x['c'],x['name'],(x.get('osm') or {}).get('name:en'))
