import sys,json;sys.path.insert(0,'/tmp/map')
C=sys.argv[1]
from cities import R as RR,ORIGIN,RB
import roads
off=json.load(open('off.json'));roads.R=RR[C];roads.OFF=off;OFF0=off
import cv2,numpy as np,json,math
from scipy import ndimage as nd
from skimage.graph import MCP_Geometric
from shapely.geometry import *
from shapely.ops import unary_union,linemerge
from shapely import affinity
from roads import parse
K=json.load(open('mpp.json'))
F=np.load('F.npy');L=np.load('L.npy');Fl=np.load('Fl.npy');H,W=Fl.shape
o_=ORIGIN[C];CX,CY=off[o_[0]][0]+o_[1],off[o_[0]][1]+o_[2]   # Dizengoff Square = world origin
def w2(p): return ((p[0]-CX)*K,(p[1]-CY)*K)   # x east, z south
# --- centre lines
rd=np.isin(Fl,[4,5,7]+([16,17] if C in('elt','nty','asd','rsh','ptk','hol','rmg','hrz') else [])); rd=nd.binary_closing(rd,iterations=7 if C in('ksb','rnn','bsv','nty','asd','rsh','elt','ptk','hol','rmg','hrz') else 3)   # Kfar Saba: bridge the Weizmann median, drawn as two carriageways
dt=nd.distance_transform_edt(rd)
cost=np.where(rd,1+6/(1+dt),14.0); cost[np.isin(Fl,[1,14])]=45
roads=[]
for n,c,o,P in parse():
    line=[]
    for A,B in zip(P,P[1:]):
        x0,x1=sorted((A[0],B[0]));y0,y1=sorted((A[1],B[1]))
        x0=int(max(0,x0-60));y0=int(max(0,y0-60));x1=int(min(W,x1+60));y1=int(min(H,y1+60))
        yy,xx=np.mgrid[y0:y1,x0:x1];dx,dy=B[0]-A[0],B[1]-A[1];LL=max(1,math.hypot(dx,dy))
        off=np.abs((xx-A[0])*dy-(yy-A[1])*dx)/LL
        m=MCP_Geometric(cost[y0:y1,x0:x1]*(1+(off/(7+LL*.05))**3));cl=lambda p:(int(min(max(p[1]-y0,0),y1-y0-1)),int(min(max(p[0]-x0,0),x1-x0-1)))
        m.find_costs([cl(A)],[cl(B)]);t=m.traceback(cl(B))
        if C in('ksb','rnn','bsv') and c=='m': t=[(A[1]-y0+(B[1]-A[1])*k/40,A[0]-x0+(B[0]-A[0])*k/40) for k in range(41)]   # dual carriageway: keep the digitised axis
        line+=[(q[1]+x0,q[0]+y0) for q in t]
    a=np.array(line,float)
    # smooth
    k=16;pad=np.vstack([np.repeat(a[:1],k,0),a,np.repeat(a[-1:],k,0)])
    s=np.stack([np.convolve(pad[:,i],np.ones(2*k+1)/(2*k+1),'valid') for i in (0,1)],1);s[0]=a[0];s[-1]=a[-1]
    g=LineString([w2(p) for p in s]).simplify(.45)
    roads.append(dict(n=n,c=c,o=o,g=g))
# circle
# extend ends to meet other roads
def ends(i):
    g=roads[i]['g'];co=list(g.coords)
    for e in (0,-1):
        p=Point(co[e]);best=(30 if roads[i]['c']!='r' else 14,None)
        for j,r in enumerate(roads):
            if j==i: continue
            d=r['g'].distance(p)
            if d<best[0]:
                q=r['g'].interpolate(r['g'].project(p));best=(d,q.coords[0])
        if best[1] and best[0]>1e-6:
            co=[best[1]]+co if e==0 else co+[best[1]]
    roads[i]['g']=LineString(co)
for i in range(len(roads)): ends(i)
# --- graph nodes
pts=[]
for i,a in enumerate(roads):
    co=a['g'].coords; pts+= [co[0],co[-1]] 
    for b in roads[i+1:]:
        x=a['g'].intersection(b['g'])
        for q in ([x] if x.geom_type=='Point' else getattr(x,'geoms',[])):
            pts.append(q.coords[0]); 
            if q.geom_type=='LineString': pts.append(q.coords[-1])
P=np.array(pts);lab=-np.ones(len(P),int);nodes=[]
from scipy.cluster.hierarchy import fcluster,linkage
lab=fcluster(linkage(P,'average'),11,'distance')
for l in range(1,lab.max()+1): nodes.append(P[lab==l].mean(0))
nodes=np.array(nodes)
edges=[];seen=set()
for r in roads:
    g=r['g'];cuts=[]
    for ni,p in enumerate(nodes):
        q=Point(p)
        if g.distance(q)<8.5:
            s=g.project(q);cuts.append((s,ni))
            if r['n']=='כיכר דיזנגוף' and s<1: cuts.append((g.length,ni))
    cuts.sort()
    if r['n']=='כיכר דיזנגוף': 
        # rotate closed ring to begin at first node
        co=list(g.coords)
    for (s0,a),(s1,b) in zip(cuts,cuts[1:]):
        if a==b and s1-s0<40: continue
        n=max(2,int((s1-s0)/3)+1);co=[g.interpolate(s).coords[0] for s in np.linspace(s0,s1,n)]
        co=np.array(co);d0=nodes[a]-co[0];d1=nodes[b]-co[-1];t=np.linspace(0,1,n)[:,None]
        co=co+d0*np.clip(1-t*3,0,1)+d1*np.clip(t*3-2,0,1)
        key=(min(a,b),max(a,b),round((s1-s0)/12))
        if key in seen: continue
        seen.add(key);l=LineString(co).simplify(.25)
        if l.length<4: continue
        edges.append(dict(a=a,b=b,n=r['n'],c=r['c'],o=r['o'],g=l))
    if r['n']=='כיכר דיזנגוף' and cuts:
        s1,a=cuts[-1];s0,b=cuts[0]
        if a!=b:
            Lr=g.length;n=8;ss=np.linspace(s1,s0+Lr,n)
            edges.append(dict(a=a,b=b,n=r['n'],c='m',o=1,g=LineString([g.interpolate(s%Lr).coords[0] for s in ss])))
# roundabouts: the junction nearest to each marked circle; the road there widens to a disc
rb={}
for t in RB.get(C,'').split():
    x,y=map(float,t[1:].split(','));q=np.array(w2((x+OFF0[t[0]][0],y+OFF0[t[0]][1])));d=np.hypot(*(nodes-q).T);j=int(d.argmin())
    if d[j]<28 and sum((e['a']==j)+(e['b']==j) for e in edges)>=3: rb[j]=13.2
    else: print('roundabout skipped',t,round(d[j],1))
print('roundabouts',len(rb))
print('roads',len(roads),'nodes',len(nodes),'edges',len(edges),'km',sum(e['g'].length for e in edges)/1000)
# --- traffic lights by template
M=cv2.imread('mosaic.png');gm=cv2.cvtColor(M,cv2.COLOR_BGR2GRAY)
G0=cv2.cvtColor(cv2.imread('/tmp/map/mosaic.png'),cv2.COLOR_BGR2GRAY);tx,ty=835+523,550+223;tpl=G0[ty-8:ty+9,tx-5:tx+6]
r=cv2.matchTemplate(gm,tpl,cv2.TM_CCOEFF_NORMED);ys,xs=np.where((r>=.72)&(r==nd.maximum_filter(r,9)))
tl=[w2((x+5,y+8)) for x,y in zip(xs,ys)];print('light icons',len(tl))
sig=set()
deg={}
for e in edges: deg[e['a']]=deg.get(e['a'],0)+1;deg[e['b']]=deg.get(e['b'],0)+1
for p in tl:
    d=np.hypot(*(nodes-np.array(p)).T)
    for j in np.argsort(d)[:1]:
        if d[j]<26 and deg.get(j,0)>=3 and int(j) not in rb: sig.add(int(j))
print('signal nodes',len(sig))
# --- buildings
bm=(Fl==1)|(Fl==14)
seed=(L==1)|(L==14); lab,n=nd.label(seed)
sz=nd.sum(seed,lab,np.arange(n+1));lab[(sz<70)[lab]]=0
# regions swallowed by outline lines: nearest seed inside building mask
idx=nd.distance_transform_edt(lab==0,return_distances=False,return_indices=True)
lb=np.where(nd.binary_dilation(bm),lab[tuple(idx)],0)
blds=[]
RW={('p',2):4.3,('m',2):5.8,('m',1):4.2,('s',2):4.9,('s',1):3.9,('r',2):4.0,('r',1):3.4}
rw=lambda e:RW[(e['c'],e['o'])]
road_u=unary_union([e['g'].buffer(rw(e)+1.3) for e in edges]+[Point(nodes[j]).buffer(v+2) for j,v in rb.items()])
for l,sl in enumerate(nd.find_objects(lb),1):
    if sl is None: continue
    y0,x0=max(0,sl[0].start-4),max(0,sl[1].start-4)
    m=(lb[y0:sl[0].stop+4,x0:sl[1].stop+4]==l)
    m=nd.binary_fill_holes(m);m=nd.binary_opening(m,iterations=2)
    if m.sum()<150: continue
    u=cv2.resize(m.astype(np.uint8)*255,None,fx=4,fy=4,interpolation=cv2.INTER_LINEAR);u=cv2.GaussianBlur(u,(0,0),5);_,u=cv2.threshold(u,127,255,0)
    cs,_=cv2.findContours(u,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
    c=max(cs,key=cv2.contourArea);p=cv2.approxPolyDP(c,7.0,True)[:,0,:]/4.0
    if len(p)<3: continue
    # square up to dominant direction
    ed=np.roll(p,-1,0)-p;ln=np.hypot(*ed.T);an=np.degrees(np.arctan2(ed[:,1],ed[:,0]))%90
    z=(ln*np.exp(4j*np.radians(an))).sum();dom=math.degrees(np.angle(z))/4
    q=[]
    k=len(p);lines=[]
    for j in range(k):
        a=an[j];df=(a-dom+45)%90-45
        th=math.atan2(ed[j,1],ed[j,0])-(math.radians(df) if abs(df)<13 else 0)
        mid=(p[j]+p[(j+1)%k])/2;lines.append((mid,np.array([math.cos(th),math.sin(th)])))
    for j in range(k):
        (m0,d0),(m1,d1)=lines[j-1],lines[j];D=d0[0]*d1[1]-d0[1]*d1[0]
        if abs(D)<.25: q.append(p[j]);continue
        t=((m1-m0)[0]*d1[1]-(m1-m0)[1]*d1[0])/D;x=m0+d0*t
        q.append(x if np.hypot(*(x-p[j]))<5 else p[j])
    poly=Polygon([w2((x+x0+.0,y+y0+.0)) for x,y in q])
    if not poly.is_valid: poly=Polygon([w2((x+x0,y+y0)) for x,y in p]).buffer(0)
    poly=poly.difference(road_u)
    if poly.geom_type!='Polygon': poly=max(getattr(poly,'geoms',[poly]),key=lambda a:a.area) if not poly.is_empty else poly
    if poly.is_empty or poly.area<45: continue
    poly=Polygon(poly.exterior).simplify(.35)
    blds.append(poly)
print('buildings',len(blds))
# --- green
green=[]
for cls in (6,8,13):
    m=nd.binary_opening(Fl==cls,iterations=2);cs,_=cv2.findContours(m.astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
    for c in cs:
        if cv2.contourArea(c)<250: continue
        p=Polygon([w2(q[0]) for q in c]).buffer(0).simplify(.8).difference(unary_union([e['g'].buffer(rw(e)+.6) for e in edges]))
        for g in ([p] if p.geom_type=='Polygon' else getattr(p,'geoms',[])):
            if g.area>60: green.append(g)
sea=[];sand=[]
if C in('nty','elt','asd'):
    raw=M[:,:,::-1].astype(int);near=lambda c,t:np.abs(raw-np.array(c)).max(2)<t
    wm=near((170,211,223),7);sm=near((255,241,186),7)|near((245,233,198),7)
    known=F>0
    for m,out_,mn in ((wm,sea,2500),(sm,sand,900)):
        idx=nd.distance_transform_edt(~known,return_distances=False,return_indices=True);m=m[tuple(idx)]   # behind the page's search box
        m=np.pad(m,900,mode='edge');m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((19,19),np.uint8));m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((9,9),np.uint8));cs,_=cv2.findContours(m.astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
        for c in cs:
            if cv2.contourArea(c)<mn/K/K: continue
            g=Polygon([w2((q[0][0]-900,q[0][1]-900)) for q in c]).buffer(0).simplify(.7)
            if out_ is sand and sea: g=g.buffer(1.5)
            g=g.difference(unary_union([e['g'].buffer(rw(e)+3) for e in edges]))
            for h in ([g] if g.geom_type=='Polygon' else getattr(g,'geoms',[])):
                if h.area>mn: out_.append(Polygon(h.exterior))
    seaU=unary_union(sea) if sea else Polygon();sand=[h for g in sand for h in [g.difference(seaU)] if h.geom_type=='Polygon' and h.area>400]
    blds=[b for b in blds if not b.intersects(seaU)];green=[g for g in green if not g.intersects(seaU)]
    print('sea',[round(g.area) for g in sea],'sand',[round(g.area) for g in sand])
bus=[]

import random
from shapely.strtree import STRtree
rng=random.Random(7)
# real bus stops from the map icon
hsv=M.astype(int);bx,by=581+523,508+223
tb=G0[by-6:by+7,bx-6:bx+7]
r=cv2.matchTemplate(gm,tb,cv2.TM_CCOEFF_NORMED);ys,xs=np.where((r>=.8)&(r==nd.maximum_filter(r,9)))
bus=[w2((x+6,y+6)) for x,y in zip(xs,ys)];print('bus stops',len(bus))
B0,B1=w2((4,60));B2,B3=w2((2838,2150 if H>2000 else 1460))
road=unary_union([e['g'].buffer(rw(e),quad_segs=5) for e in edges]+[Point(nodes[j]).buffer(v,quad_segs=10) for j,v in rb.items()]);road=road.buffer(3,quad_segs=4).buffer(-3,quad_segs=4)
road=road.simplify(.12)
world=box(B0-60,B1-60,B2+60,B3+60)
blocks=world.difference(road);blocks=[b for b in blocks.geoms if b.area>14 and not b.buffer(-.7).is_empty]
print('blocks',len(blocks))
blds=[b for b in (x.difference(road.buffer(1.4)) for x in blds) if b.geom_type=='Polygon' and b.area>45]
# towers of Dizengoff Center (two circles drawn on the map)
towers=[]
for (x,y,rad,fl) in ():
    towers.append((Point(w2((x,y))).buffer(rad,quad_segs=5),fl))
eg=[e['g'] for e in edges];et=STRtree(eg);bt=STRtree(blds)
out=[]
rot=[e for e in edges ];rotg=None
import statistics
hist=[]
for bi,b in enumerate(blds):
    b=Polygon(b.exterior);b=b if b.exterior.is_ccw else Polygon(list(b.exterior.coords)[::-1])
    co=list(b.exterior.coords)[:-1];c=b.centroid;rng2=random.Random(bi*7919+3)
    near=eg[et.nearest(c)];ne=edges[et.nearest(c)];cl=ne['c'] if near.distance(b)<16 else 'x'
    A=b.area
    f={'m':rng2.choice([4,4,5,5,6,7]),'s':rng2.choice([3,4,4,5,6]),'r':rng2.choice([3,3,4,4,5]),'x':rng2.choice([2,3,3,4]),'p':rng2.choice([2,3,3,4,5])}[cl]
    if A<90: f=min(f,3)
    if A>2500: f=5
    ty=rng2.choices([0,1,2],[0,.42,.58] if C=='jlm' else [.12,.8,.08] if C in('ksb','rnn','nty','asd','rsh','ptk','hol','rmg','hrz') else [.2,.5,.3] if C in('bsv','elt') else [.4,.45,.15])[0]     # 0 bauhaus, 1 later apartment block, 2 eclectic
    south=A>700 and near.distance(b)<30 and rng2.random()<(.10 if C=='jlm' else .07)
    if south: f=rng2.randint(8,12) if C in('ksb','rnn','rsh','ptk','hol','hrz') else 6 if C in('bsv','elt') else rng2.randint(9,17);ty=1 if C=='jlm' else 3;south=False
    if south and A>420 and rng2.random()<.38: f=rng2.randint(17,33);ty=3
    if south and ty==0 and rng2.random()<.5: ty=2
    # per edge: 0 party wall, 1 side/back, 2 street, 3 shops
    fl=[]
    for j in range(len(co)):
        p,q=np.array(co[j]),np.array(co[(j+1)%len(co)]);d=q-p;l=np.hypot(*d)
        if l<1.2: fl.append(0);continue
        n=np.array([d[1],-d[0]])/l;m=(p+q)/2
        ray=LineString([m+n*.4,m+n*16]);hit=[k for k in bt.query(ray) if k!=bi and blds[k].intersects(ray)]
        gap=min([blds[k].distance(Point(m)) for k in hit],default=99)
        ei=[k for k in et.query(ray.buffer(3)) if eg[k].distance(ray)<3]
        if gap<1.6: fl.append(0)
        elif ei and gap>9:
            e=edges[ei[0]];s=e['g'].distance(Point(m))-rw(e)
            fl.append(3 if (e['c']=='p' and s<9) or (e['c']=='m' and s<9) or (e['c']=='s' and s<7 and rng2.random()<.7) or (e['c']=='r' and s<4.5 and rng2.random()<.25) else 2)
        else: fl.append(1)
    out.append(dict(p=[round(v*10) for xy in co for v in xy],f=f,t=ty,e=''.join(map(str,fl))))
for t,fl in towers:
    t=t if t.exterior.is_ccw else Polygon(list(t.exterior.coords)[::-1]);co=list(t.exterior.coords)[:-1];out.append(dict(p=[round(v*10) for xy in co for v in xy],f=fl,t=3,e='1'*len(co)))
print('edge flags',{k:sum(o['e'].count(k) for o in out) for k in '0123'})
# street furniture
bz=unary_union([b.buffer(.5) for b in blds]);from shapely.prepared import prep
bp=prep(bz);roadp=prep(road.buffer(.25));N=nodes
lamps=[];trees=[];cars=[];
def nd2(p): return np.hypot(*(N-np.array(p)).T).min()
used=set()
for ei,e in enumerate(edges):
    g=e['g'];w=rw(e);Lg=g.length
    for side in (1,-1):
        def at(s,o):
            p=np.array(g.interpolate(s).coords[0]);q=np.array(g.interpolate(min(Lg,s+.5)).coords[0]);p0=np.array(g.interpolate(max(0,s-.5)).coords[0])
            d=q-p0;d/=np.hypot(*d)+1e-9;n=np.array([-d[1],d[0]])*side;return p+n*o,d,n
        s=9+(0 if side>0 else 14)
        while s<Lg-6:
            p,d,n=at(s,w+.75);P0=Point(p)
            if (side>0 or e['c'] in 'mp') and not bp.contains(P0) and not roadp.contains(P0): lamps.append((p[0],p[1],-n[0],-n[1]))
            s+={'r':31,'p':21}.get(e['c'],27)
        s=7+rng.random()*4
        dens={'m':9.5,'s':10,'r':12,'p':13}[e['c']]
        blvd=e['n'].startswith('שדרות')
        while s<Lg-7:
            p,d,n=at(s,w+1.5);P0=Point(p)
            if not roadp.contains(P0) and not any(q.contains(P0) for q in sea+sand) and not bp.intersects(P0.buffer(1.3)) and min([math.dist(p,l[:2]) for l in lamps[-14:]],default=9)>2.6 and rng.random()<(.8 if not blvd else .95):
                trees.append((p[0],p[1],rng.random(),1 if blvd else 0))
            s+=dens*(.75+rng.random()*.6)
        # parking
        if e['c']!='p' and ((e['o']==2 and e['c']=='s') or side>0):
            s=13
            while s<Lg-13:
                p,d,n=at(s,w-1.05)
                if nd2(p)>13 and rng.random()<.74 and min([math.dist(p,b) for b in bus],default=99)>13:
                    dd=d if (side>0) else -d
                    # x,z,dirx,dirz
                    cars.append((p[0],p[1],dd[0],dd[1]))
                s+=5.7
for g in green:   # parks
    x0,y0,x1,y1=g.bounds
    for _ in range(int(g.area/85)):
        p=(rng.uniform(x0,x1),rng.uniform(y0,y1))
        if g.contains(Point(p)) and g.exterior.distance(Point(p))>1.5 and True: trees.append((p[0],p[1],rng.random(),1))
def dedupe(L,r):
    ou=[];grid={}
    for t in L:
        k=(int(t[0]//r),int(t[1]//r))
        if any(math.dist(t[:2],u[:2])<r for a in(-1,0,1) for b in(-1,0,1) for u in grid.get((k[0]+a,k[1]+b),[])): continue
        grid.setdefault(k,[]).append(t);ou.append(t)
    return ou
lamps=dedupe(lamps,9);trees=dedupe(trees,4.2);cars=dedupe(cars,4.6)
print('lamps',len(lamps),'trees',len(trees),'parked',len(cars))
r1=lambda v:round(float(v),1)
fl=lambda L,k=1:[round(float(v),k) for t in L for v in t]
def poly(b): return [[round(v*10) for xy in list(ring.coords)[:-1] for v in xy] for ring in [b.exterior]+[h for h in b.interiors]]
bsn=[]
for p in bus:
    k=et.nearest(Point(p));e=edges[k];g=e['g']
    if g.distance(Point(p))>16: continue
    s=g.project(Point(p));q=np.array(g.interpolate(s).coords[0]);v=np.array(p)-q
    a=np.array(g.interpolate(min(g.length,s+1)).coords[0])-np.array(g.interpolate(max(0,s-1)).coords[0]);a/=np.hypot(*a)
    n=np.array([-a[1],a[0]]);n*=1 if (v@n)>0 else -1;q=q+n*(rw(e)+1.5);bsn.append((q[0],q[1],-n[0],-n[1]))
bsn=dedupe(bsn,12);print('stops kept',len(bsn))
D=dict(id=C,bounds=[r1(B0),r1(B1),r1(B2),r1(B3)],nodes=[[r1(x),r1(y),1 if i in sig else 0]+([rb[i]] if i in rb else []) for i,(x,y) in enumerate(nodes)],
 edges=[dict(a=int(e['a']),b=int(e['b']),n=e['n'],c=e['c'],o=e['o'],w=rw(e),p=[round(v*10) for xy in e['g'].coords for v in xy]) for e in edges],
 blds=out,blocks=[poly(b) for b in blocks],green=[poly(g)[0] for g in green],**(dict(sea=[poly(g)[0] for g in sea],sand=[poly(g)[0] for g in sand]) if sea or sand else {}),lamps=fl(lamps,2),trees=fl(trees,2),cars=fl(cars,2),bus=fl(bsn,2))
json.dump(D,open(f'/home/claude/tlv-night/public/map-{C}.json','w'),ensure_ascii=False,separators=(',',':'))
v=np.full((H,W,3),(70,70,70),np.uint8)
i2=lambda c:np.array([[x/K+CX,y/K+CY] for x,y in c],np.int32)
for b in blocks:
    cv2.fillPoly(v,[i2(b.exterior.coords)]+[i2(h.coords) for h in b.interiors],(225,225,225))
for g in green: cv2.fillPoly(v,[i2(g.exterior.coords)],(150,220,150))
for b,o in zip(blds,out): cv2.fillPoly(v,[i2(b.exterior.coords)],[(90,140,220),(120,170,200),(150,120,200),(200,90,60)][o['t']])
for e in edges: cv2.polylines(v,[i2(e['g'].coords)],False,(0,220,255),1)
for t in trees: cv2.circle(v,tuple(int(q) for q in i2([t[:2]])[0]),3,(40,130,40),-1)
for t in cars: cv2.circle(v,tuple(int(q) for q in i2([t[:2]])[0]),2,(0,0,220),-1)
for t in lamps: cv2.circle(v,tuple(int(q) for q in i2([t[:2]])[0]),2,(0,255,255),-1)
for t in bsn: cv2.circle(v,tuple(int(q) for q in i2([t[:2]])[0]),6,(255,0,0),-1)
for j,p in enumerate(nodes): cv2.circle(v,tuple(int(q) for q in i2([p])[0]),7,(0,0,255) if j in sig else (255,120,0),2)

for g in sea: cv2.fillPoly(v,[i2(g.exterior.coords)],(220,170,90))
for g in sand: cv2.fillPoly(v,[i2(g.exterior.coords)],(170,220,245))
cv2.imwrite('v.jpg',cv2.resize(v,None,fx=.38,fy=.38,interpolation=cv2.INTER_AREA));pass

# signed distance fields, 1 m/px: R road edge (+ = pavement), G building (+ = outside)
S=2
def rast(polys,holes=True):
    im=np.zeros((int((B3-B1)*S),int((B2-B0)*S)),np.uint8);f=lambda c:np.array([[(x-B0)*S,(y-B1)*S] for x,y in c],np.int32)
    for p in polys: cv2.fillPoly(im,[f(p.exterior.coords)]+[f(h.coords) for h in p.interiors],1)
    return im
def sd(m): return (nd.distance_transform_edt(m)-nd.distance_transform_edt(1-m))/S
bl=sd(rast(blocks));bd=sd(1-rast(blds+sea));gr=rast(green).astype(np.float32)
h,w=bl.shape;sz=(w//2,h//2)
q=lambda a:cv2.resize(np.clip(a*10+128,0,255).astype(np.float32),sz,interpolation=cv2.INTER_AREA).round().astype(np.uint8)
g=(cv2.resize(cv2.GaussianBlur(gr,(0,0),1),sz,interpolation=cv2.INTER_AREA)*255).astype(np.uint8)
cv2.imwrite('sdf.png',np.dstack([g,q(bd),q(bl)]));print('sdf',sz)

cv2.imwrite(f'/home/claude/tlv-night/public/sdf-{C}.webp',cv2.imread('sdf.png'),[cv2.IMWRITE_WEBP_QUALITY,101])
