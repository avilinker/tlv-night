#!/usr/bin/env python3
"""Cats and dogs modelled as smooth distance fields and baked to the compact vehicle format (same as tools/cars.mjs).
colour rgb = (shade, white mask, stripe mask); colour alpha = body part: 0 body, 1-4 legs FL FR BL BR, 5 tail, 6 head, 7 eye, 8 nose/claw."""
import numpy as np, struct, json, base64, os
from skimage.measure import marching_cubes
import fast_simplification as fs
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public','models')
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b+(a-b)*h-k*h*(1-h)
def cone(P,a,b,ra,rb):
    a,b=np.array(a),np.array(b); d=b-a; t=np.clip(((P-a)@d)/(d@d),0,1); return np.linalg.norm(P-a-t[...,None]*d,axis=-1)-(ra+(rb-ra)*t)
def ell(P,c,r): r=np.array(r); q=(P-np.array(c))/r; k=np.linalg.norm(q,axis=-1); g=np.linalg.norm(q/r,axis=-1); return k*(k-1)/np.maximum(g,1e-6)
def build(parts,box,h,tris,name,k=.03):
    ax=[np.arange(box[i][0],box[i][1],h) for i in range(3)]; G=np.stack(np.meshgrid(*ax,indexing='ij'),-1); F=None; near=[]
    for f,part,kk in parts:
        d=f(G); near.append((d,part)); F=d if F is None else smin(F,d,kk)
    F=F+.0  # fur ruffles the outline a little
    v,t,_,_=marching_cubes(F,0,spacing=(h,)*3); v=v+np.array([a[0] for a in ax])
    v,t=fs.simplify(v.astype(np.float32),t.astype(np.int32),target_count=tris); v=np.asarray(v,float); t=np.asarray(t)
    e=h*.5; N=np.zeros_like(v)
    def S(p):
        F=None
        for f,_,kk in parts: d=f(p); F=d if F is None else smin(F,d,kk)
        return F
    for i in range(3): o=np.zeros(3); o[i]=e; N[:,i]=S(v+o)-S(v-o)
    N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
    c=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]); 
    if (np.einsum('ij,ij->i',c,N[t[:,0]])<0).mean()>.5: t=t[:,::-1]
    D=np.stack([f(v) for f,_,_ in parts]); part=np.array([p for _,p,_ in parts])[D.argmin(0)]
    return v,N,t,part
def write(name,v,N,t,part,rgb):
    nv,ni=len(v),t.size; sc=np.abs(v).max()/32767; b=struct.pack('<IIfI',nv,ni,sc,0)+np.round(v/sc).astype('<i2').tobytes()+np.concatenate([np.round(N*127),np.zeros((nv,1))],1).astype('i1').tobytes()+np.concatenate([np.clip(rgb*255,0,255),part[:,None]],1).astype('u1').tobytes()+t.astype('<u2').tobytes()
    json.dump({'b64':base64.b64encode(b).decode()},open(f'{OUT}/{name}.bin.json','w')); print(name,nv,ni//3,len(b),v.min(0).round(3),v.max(0).round(3))
def paint(v,part,N,white,stripes):
    s=.82+.18*np.clip(N[:,1]*.5+.5,0,1); return np.stack([s,white(v,part,N),stripes(v,part,N)],1)
C=lambda *a:(lambda P:cone(P,*a)); E=lambda *a:(lambda P:ell(P,*a))
two=lambda f:[f(-1),f(1)]
def cat(sit):
    p=[]
    if not sit:
        p+=[(C((0,.205,.12),(0,.2,-.11),.062,.066),0,.02),(E((0,.185,.0),(.056,.066,.15)),0,.04),(E((0,.215,-.12),(.055,.07,.075)),0,.04),(E((0,.2,.135),(.05,.068,.06)),0,.04),(C((0,.225,.15),(0,.268,.2),.045,.042),0,.035)]
        for s,(a,b) in zip((-1,1),((1,3),(2,4))):
            x=s*.034; p+=[(C((x,.17,.135),(x,.095,.125),.026,.0165),a,.025),(C((x,.095,.125),(x,.022,.14),.0165,.013),a,.012),(E((x,.013,.15),(.0165,.013,.024)),a,.01),(E((x*1.05,.185,-.13),(.028,.058,.05)),b,.03),(C((x,.14,-.115),(x,.1,-.165),.024,.0155),b,.02),(C((x,.1,-.165),(x,.025,-.15),.0145,.0125),b,.012),(E((x,.013,-.138),(.0165,.013,.026)),b,.01)]
        T=[(0,.235,-.17),(0,.27,-.23),(0,.33,-.275),(0,.4,-.29),(0,.455,-.275)]; hd=np.array((0,.285,.235))
    else:
        p+=[(C((0,.08,-.07),(0,.215,.045),.075,.052),0,.03),(E((0,.075,-.065),(.078,.075,.095)),0,.04),(E((0,.18,.03),(.052,.075,.058)),0,.04),(C((0,.235,.05),(0,.275,.075),.044,.04),0,.03)]
        for s in(-1,1): p+=[(C((s*.03,.17,.055),(s*.026,.02,.085),.024,.0135),0,.02),(E((s*.026,.012,.095),(.016,.012,.023)),0,.01),(E((s*.062,.06,-.03),(.03,.055,.075)),0,.03),(E((s*.066,.014,.04),(.018,.014,.036)),0,.012)]
        T=[(0,.03,-.15),(.05,.022,-.17),(.1,.02,-.12),(.115,.018,-.04),(.1,.017,.03)]; hd=np.array((0,.31,.085))
    rad=[.018,.016,.015,.014,.011]
    for i in range(4): p.append((C(T[i],T[i+1],rad[i],rad[i+1]),0 if sit else 5,.012))
    H=lambda *q:tuple(hd+np.array(q))
    p+=[(E(H(0,0,0),(.047,.042,.046)),6,.03),(E(H(0,-.016,.036),(.025,.018,.022)),6,.02)]
    for s in(-1,1): p+=[(E(H(s*.026,-.01,.018),(.022,.02,.024)),6,.014),(C(H(s*.026,.03,-.006),H(s*.034,.069,-.004),.0165,.0035),6,.008)]
    v,N,t,part=build(p,[(-.15,.16),(-.01,.5),(-.33,.33)],.0045,3400,'cat')
    d=v-hd
    for s in(-1,1): part[(np.abs(d[:,0]-s*.0195)<.0062)&(np.abs(d[:,1]-.006)<.0058)&(d[:,2]>.03)]=7
    part[(np.abs(d[:,0])<.0065)&(np.abs(d[:,1]+.01)<.005)&(d[:,2]>.052)]=8
    def white(v,part,N): w=np.clip((.045-v[:,1])/.02,0,1); w=np.maximum(w,np.clip(((.2 if not sit else .22)-v[:,1])/.04,0,1)*np.clip((v[:,2]-(.1 if not sit else .055))/.03,0,1)*(np.abs(v[:,0])<.045)); w=np.maximum(w,np.clip((-d[:,1]-.004)/.01,0,1)*(part==6)*np.clip((d[:,2]-.02)/.01,0,1)); return w
    def stripes(v,part,N): a=v[:,2]*(1 if not sit else .8)+v[:,1]*(.15 if not sit else -.9); s=np.sin(a*150+np.sin(v[:,0]*60)*1.2); s=np.clip(s*1.6-.3,0,1)*np.clip(N[:,1]*1.5+1.1,0,1); return np.where(part==6,s*.55*(d[:,1]>.005),s)
    write('cat_sit' if sit else 'cat',v,N,t,part,paint(v,part,N,white,stripes))
def dog():
    p=[(C((0,.46,.2),(0,.455,-.2),.098,.082),0,.04),(E((0,.425,.14),(.088,.125,.15)),0,.05),(E((0,.445,-.1),(.076,.085,.16)),0,.05),(E((0,.455,-.2),(.08,.095,.1)),0,.05),(C((0,.5,.23),(0,.62,.315),.072,.058),0,.05)]
    for s,(a,b) in zip((-1,1),((1,3),(2,4))):
        x=s*.062; p+=[(C((x,.4,.19),(x,.235,.175),.046,.029),a,.04),(C((x,.235,.175),(x,.05,.195),.027,.021),a,.02),(E((x,.024,.215),(.03,.024,.045)),a,.015),(E((x*1.05,.42,-.21),(.047,.105,.082)),b,.045),(C((x,.32,-.19),(x,.21,-.28),.042,.025),b,.03),(C((x,.21,-.28),(x,.05,-.25),.023,.02),b,.02),(E((x,.024,-.228),(.029,.024,.045)),b,.015)]
    T=[(0,.5,-.28),(0,.55,-.36),(0,.62,-.42),(0,.7,-.44)]; r=[.03,.028,.024,.014]
    for i in range(3): p.append((C(T[i],T[i+1],r[i],r[i+1]),5,.02))
    hd=np.array((0,.67,.37)); H=lambda *q:tuple(hd+np.array(q))
    p+=[(E(H(0,0,0),(.07,.066,.08)),6,.04),(C(H(0,-.018,.05),H(0,-.034,.15),.04,.029),6,.03),(E(H(0,-.03,.148),(.026,.022,.026)),6,.015)]
    for s in(-1,1): p+=[(C(H(s*.055,.045,-.02),H(s*.088,-.02,0),.022,.02),6,.012),(C(H(s*.088,-.02,0),H(s*.09,-.055,.012),.02,.011),6,.01),(E(H(s*.03,.022,.052),(.022,.018,.022)),6,.015)]
    v,N,t,part=build(p,[(-.17,.171),(-.01,.8),(-.5,.58)],.0085,3600,'dog'); d=v-hd
    for s in(-1,1): part[(np.abs(d[:,0]-s*.034)<.0095)&(np.abs(d[:,1]-.02)<.0095)&(d[:,2]>.058)]=7
    part[(np.abs(d[:,0])<.016)&(np.abs(d[:,1]+.021)<.013)&(d[:,2]>.163)]=8
    def white(v,part,N): w=np.clip((.11-v[:,1])/.04,0,1); w=np.maximum(w,np.clip((v[:,2]-.17)/.05,0,1)*np.clip((.5-v[:,1])/.06,0,1)*(np.abs(v[:,0])<.06)); return np.maximum(w,(part==5)*np.clip((v[:,1]-.65)/.03,0,1))
    def stripes(v,part,N): q=np.sin(v[:,0]*17+1)*np.sin(v[:,1]*13+.6)*np.sin(v[:,2]*11+2.1); back=np.clip((v[:,1]-.46)/.05,0,1)*(np.abs(v[:,2])<.3); ear=(part==6)*(np.abs(d[:,0])>.068); return np.clip(np.maximum(np.clip(q*4-.6,0,1)*.0+back*.75,ear*.9),0,1)
    write('dog',v,N,t,part,paint(v,part,N,white,stripes))
cat(False);cat(True);dog()
