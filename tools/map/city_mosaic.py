import sys,json;sys.path.insert(0,'/tmp/map')
from cities import S as SS
C=sys.argv[1]
import cv2,numpy as np,glob,math
D='/tmp/claude-tool-results/*/'
Z=SS[C];S={v[0]:(v[1],v[2]) for v in Z.values()};L8={v[0]:k for k,v in Z.items()}
W=256*2**18
def px(la,lo):
    s=math.sin(math.radians(la)); return ((lo+180)/360*W,(0.5-math.log((1+s)/(1-s))/(4*math.pi))*W)
im={k:cv2.imread(glob.glob(D+f'*{k}*')[0]) for k in S}
P={k:px(*v) for k,v in S.items()}
x0=min(p[0] for p in P.values())-750; y0=min(p[1] for p in P.values())-420
def ok(k):
    m=np.zeros((780,1500),np.uint8); m[56:,:]=1; m[:106,:352]=0; m[738:,:108]=0; m[60:417,1455:]=0; m[760:,1055:]=0
    if k=='none': m[:457,:352]=0
    return m
# refine registration sequentially by template matching vs placed
off={}
order=list(S)
H,Wd=(1500 if len(SS[C])==4 else 2300),2860
M=np.zeros((H,Wd,3),np.uint8);F=np.zeros((H,Wd),np.uint8)
for k in order:
    bx=int(round(P[k][0]-x0-750)); by=int(round(P[k][1]-y0-417.5))
    mk=ok(k);best=(1e9,0,0)
    if off:
        g=cv2.cvtColor(im[k],cv2.COLOR_BGR2GRAY).astype(np.int16);G=cv2.cvtColor(M,cv2.COLOR_BGR2GRAY).astype(np.int16)
        for dy in range(-6,7):
            for dx in range(-6,7):
                X,Y=bx+dx,by+dy
                if X<0 or Y<0: continue
                a=G[Y:Y+780,X:X+1500];f=(F[Y:Y+780,X:X+1500]>0)&(mk[:a.shape[0],:a.shape[1]]>0)
                e=np.abs(a-g[:a.shape[0],:a.shape[1]])[f]
                if e.size>2000 and e.mean()<best[0]: best=(e.mean(),dx,dy)
    print(k,bx,by,best)
    X,Y=bx+best[1],by+best[2]; off[k]=(X,Y)
    a=M[Y:Y+780,X:X+1500];f=(F[Y:Y+780,X:X+1500]==0)&(mk[:a.shape[0],:a.shape[1]]>0)
    a[f]=im[k][:a.shape[0],:a.shape[1]][f]; F[Y:Y+780,X:X+1500][f]=1
ys,xs=np.where(F>0);print(xs.min(),xs.max(),ys.min(),ys.max(),'origin',x0,y0)
cv2.imwrite(f'/tmp/map/{C}/mosaic.png',M);np.save(f'/tmp/map/{C}/F.npy',F);json.dump({L8[k]:v for k,v in off.items()},open(f'/tmp/map/{C}/off.json','w'));json.dump(W and 156543.03392*math.cos(math.radians(list(S.values())[2][0]))/2**18,open(f'/tmp/map/{C}/mpp.json','w'))
# metres per px
print('mpp',156543.03392*math.cos(math.radians(32.0707))/2**18)
