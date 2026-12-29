import cv2,numpy as np,json
from scipy import ndimage as nd
M=cv2.imread('mosaic.png')[:,:,::-1].astype(np.int16);F=np.load('F.npy')
pal={17:(252,214,164),1:(217,208,201),2:(196,186,178),3:(242,239,233),4:(255,255,255),5:(221,221,232),6:(200,250,204),7:(247,250,191),8:(205,235,176),9:(255,255,229),10:(238,238,238),11:(255,214,209),12:(170,211,223),13:(170,203,175),14:(192,176,166),15:(224,223,223),16:(249,178,156)}
# 1 bld 2 bld outline 3 land 4 road 5 pedestrian 6 park 7 yellow road 8 grass 9 school 10 parking 11 retail 12 water 13 cemetery 14 synagogue bld
H,W=F.shape;best=np.full((H,W),999.);L=np.zeros((H,W),np.uint8)
for k,c in pal.items():
    d=np.abs(M-np.array(c)).max(2).astype(float)
    t={2:9,1:7,3:6,4:5}.get(k,8)
    m=(d<best)&(d<t);best[m]=d[m];L[m]=k
L[F==0]=0
# drop small white / tiny specks (text halos)
for k,mn in ((4,900),(5,400),(3,60),(1,40),(10,400),(9,400),(11,400),(8,150),(6,300),(12,150),(13,500),(7,800),(14,60)):
    lab,n=nd.label(L==k); s=nd.sum(L==k,lab,np.arange(n+1)); L[(s<mn)[lab]&(L==k)]=0
U=L.copy(); U[U==2]=0
idx=nd.distance_transform_edt(U==0,return_distances=False,return_indices=True)
Fl=U[tuple(idx)]; Fl[F==0]=0
np.save('L.npy',L);np.save('Fl.npy',Fl)
col=np.zeros((256,3),np.uint8)
for k,c in pal.items(): col[k]=c
col[4]=(40,40,40);col[1]=(200,120,60);col[3]=(235,235,225)
Fl[Fl==15]=3;Fl[Fl==16]=7;L[L==15]=3;L[L==16]=7;np.save('L.npy',L);np.save('Fl.npy',Fl)
cv2.imwrite('fl.png',col[Fl][:,:,::-1])
