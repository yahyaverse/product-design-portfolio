import xml.etree.ElementTree as ET, math, pickle, sys, collections
LAT0,LON0=35.65950,139.70055
p=math.radians(LAT0); a=6378137.0; e2=.00669437999
N=a/math.sqrt(1-e2*math.sin(p)**2); M=a*(1-e2)/(1-e2*math.sin(p)**2)**1.5
def loc(lat,lon,h): return (math.radians(lon-LON0)*N*math.cos(p), math.radians(lat-LAT0)*M, h)
G='{http://www.opengis.net/gml}'
def tag(e): return e.tag.split('}')[-1]
def rings(el):
    out=[]
    for pg in el.iter(G+'Polygon'):
        ext=pg.find(f'{G}exterior/{G}LinearRing/{G}posList')
        if ext is None: continue
        v=list(map(float,ext.text.split())); r=[loc(*v[i:i+3]) for i in range(0,len(v),3)][:-1]
        holes=[]
        for h in pg.findall(f'{G}interior/{G}LinearRing/{G}posList'):
            v=list(map(float,h.text.split())); holes.append([loc(*v[i:i+3]) for i in range(0,len(v),3)][:-1])
        lr=pg.find(f'{G}exterior/{G}LinearRing')
        out.append((r,holes,lr.get(G+'id')))
    return out
def parse(fn,limit):
    objs=[]; tex=None
    for ev,el in ET.iterparse(fn,events=('end',)):
        if tag(el)=='cityObjectMember':
            o=el[0]; rec={'kind':tag(o),'id':o.get(G+'id'),'attr':{},'geo':[]}
            for c in o.iter():
                t=tag(c)
                if c.text and c.text.strip() and len(c.text)<200 and t not in('posList','pos'): rec['attr'].setdefault(t,c.text.strip())
            def walk(e,ctx):
                t=tag(e)
                if t.startswith('lod') and any(k in t for k in('Geometry','MultiSurface','Solid','Implicit')):
                    if t in ('lod2Solid','lod1Solid','lod0RoofEdge') and t=='lod2Solid': return
                    r=rings(e)
                    if r: rec['geo'].append((t,ctx,r))
                    return
                for c in e: walk(c, t if t[0].isupper() else ctx)
            walk(o,rec['kind'])
            pts=[q for _,_,rs in rec['geo'] for r in rs for q in r[0]]
            if pts:
                cx=sum(q[0] for q in pts)/len(pts); cy=sum(q[1] for q in pts)/len(pts); d=min(math.hypot(q[0],q[1]) for q in pts)
                rec['c']=(cx,cy); rec['d']=d; rec['z']=(min(q[2] for q in pts),max(q[2] for q in pts))
                if d<limit: objs.append(rec)
            el.clear()
        elif tag(el)=='appearanceMember':
            pass
    return objs
if __name__=='__main__':
    for k,l in (('bldg',330),('tran',150),('frn',110),('veg',160)):
        o=parse(f'plateau/53393596_{k}_6697_op.gml',l); pickle.dump(o,open(k+'.pkl','wb'))
        print(k,len(o),collections.Counter((r['kind'],)+tuple(sorted({g[0] for g in r['geo']})) for r in o).most_common(12))
