import cv2,numpy as np,glob,math
D=glob.glob('/tmp/claude-tool-results/*/')[0]
S={'z4upod':(32.0785,34.7712),'2wh8e0':(32.0785,34.778402),'q7ohes':(32.0775,34.7740),'9yk28b':(32.075404,34.771197),'f4fyy9':(32.075404,34.778402),'lqrvh2':(32.072304,34.771197),'ssozg3':(32.072304,34.778402),'kwycev':(32.069204,34.771197),'ol8qcv':(32.069204,34.778402),'7n2qvw':(32.066099,34.771197),'20r6r9':(32.066099,34.778402),'gvmwhi':(32.0630,34.7712)}
W=256*2**18
def px(la,lo):
    s=math.sin(math.radians(la)); return ((lo+180)/360*W,(0.5-math.log((1+s)/(1-s))/(4*math.pi))*W)
im={k:cv2.imread(glob.glob(D+f'*{k}*')[0]) for k in S}
P={k:px(*v) for k,v in S.items()}
x0=min(p[0] for p in P.values())-750; y0=min(p[1] for p in P.values())-420
def ok(k):
    m=np.zeros((780,1500),np.uint8); m[56:,:]=1; m[:106,:352]=0; m[738:,:108]=0; m[60:417,1455:]=0; m[760:,1055:]=0
    if k=='z4upod': m[:457,:352]=0
    return m
# refine registration sequentially by template matching vs placed
off={}
order=['q7ohes','9yk28b','z4upod','2wh8e0','f4fyy9','lqrvh2','ssozg3','kwycev','ol8qcv','7n2qvw','20r6r9','gvmwhi']
H,Wd=4400,2860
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
cv2.imwrite('mosaic.png',M);np.save('F.npy',F)
# metres per px
print('mpp',156543.03392*math.cos(math.radians(32.0707))/2**18)
