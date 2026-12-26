import sys,pickle,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)))); import parse
for k,l in (('bldg',420),('tran',170),('frn',120),('veg',170)):
    o=[]
    for m in ('53393595','53393596'):
        f=f'plateau/{m}_{k}_6697_op.gml'
        if os.path.exists(f) and os.path.getsize(f)>1000: o+=parse.parse(f,l)
    pickle.dump(o,open(k+'.pkl','wb')); print(k,len(o))
