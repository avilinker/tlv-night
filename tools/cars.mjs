import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {MeshoptSimplifier as S} from 'meshoptimizer';import fs from 'fs';
await S.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
const id=n=>/head ?light/i.test(n)?4:/tail/i.test(n)?5:/beacon red/i.test(n)?6:/beacon blue/i.test(n)?7:/destination/i.test(n)?10:/band|livery|taxi/i.test(n)?9:/paint/i.test(n)?1:/glass/i.test(n)?2:/chrome/i.test(n)?3:/plate/i.test(n)&&!/skid/.test(n)?8:/indicator/i.test(n)?11:0;
const V={saloon:['v_saloon/v_saloon/props/v_saloon_sports_car_driver',21000],hatch:['v_hatch/v_hatch/props/v_hatch_car_driver',15000],police:['v_police/v_police/props/v_police_sports_car_driver',21500],taxi:['v_taxi/v_taxi/props/v_taxi_sports_car_driver',21500],suv:['v_suv/v_suv/props/v_suv_suv_driver',21000],van:['v_van/v_van/props/v_van_suv_driver',15000],bus:['v_bus/v_bus/props/v_bus_suv_driver',13000],scooter:['rider/rider/props/rider_motorcycle',16000],bike:['r_bike/r_bike/props/r_bike_bicycle',14000],moto:['r_moto/r_moto/props/r_moto_motorcycle',18000]};
const ONLY=process.argv.slice(2);if(ONLY.length)for(const k in V)if(!ONLY.includes(k))delete V[k];
const O='/home/claude/tlv-night/public/models/';fs.mkdirSync(O,{recursive:true});
for(const[k0,[f,target0]]of Object.entries(V))for(const lod of ['scooter','bus','bike','moto'].includes(k0)?[0]:[0,1]){const k=k0+(lod?'_l':''),target=lod?4200:target0;
 const d=await io.read('out/'+f+'.glb');const split=['scooter','bike','moto'].includes(k0);const PART={};const partOf=n=>{for(let q=n;q;q=q.getParentNode?.())if(/Rear_wheel/.test(q.getName()))return['rw',q];else if(/Front_wheel/.test(q.getName()))return['fw',q];else if(/Crank/.test(q.getName()))return['cr',q];else if(/Pedal/.test(q.getName()))return['cr',null];return['',null]};
 const ALL={};for(const n of d.getRoot().listNodes())if(split&&n.getMesh()===null&&/Rear_wheel|Front_wheel|Crank/.test(n.getName()))console.log(k,n.getName(),n.getWorldTranslation().map(x=>x.toFixed(3)).join());
 for(const part of split?['','rw','fw','cr']:['']){const G={};let tot=0;
 for(const n of d.getRoot().listNodes()){const m=n.getMesh();if(!m)continue;const skin=n.getSkin();const cls=j=>{for(let q=skin.listJoints()[j];q;q=q.getParentNode())if(/Rear_wheel/.test(q.getName()))return'rw';else if(/Front_wheel/.test(q.getName()))return'fw';else if(/Crank|Pedal/.test(q.getName()))return'cr';return''};const pn=d.getRoot().listNodes().find(q=>part=='rw'?/Rear_wheel/.test(q.getName()):/Front_wheel/.test(q.getName()));const crank=split&&d.getRoot().listNodes().find(q=>/Crank/.test(q.getName()));const pv=part==='cr'&&crank?crank.getWorldTranslation():part?pn.getWorldTranslation():[0,0,0];const M=n.getWorldMatrix();
  for(const p of m.listPrimitives()){const mt=p.getMaterial();const nm=mt.getName();if(/upholstery|cabin/i.test(nm)&&!['scooter','bus','bike','moto'].includes(k))continue;if(lod&&/plate|indicator|revers|chrome/i.test(nm))continue;
   const J0=skin&&p.getAttribute('JOINTS_0'),W0=skin&&p.getAttribute('WEIGHTS_0'),j1=[],j2=[],wOf=j=>{if(split||!J0)return 0;J0.getElement(j,j1);W0.getElement(j,j2);let m=0;for(let q=1;q<4;q++)if(j2[q]>j2[m])m=q;const nmj=(()=>{for(let q=skin.listJoints()[j1[m]];q;q=q.getParentNode?.())if(/Wheel_(front|rear)/i.test(q.getName()))return q.getName();return''})();return/front/i.test(nmj)?1:/rear/i.test(nmj)?2:0};const i=id(nm),c=mt.getBaseColorFactor(),key=nm;const g=G[key]??={i,c,rough:mt.getRoughnessFactor(),pos:[],nor:[],idx:[],w:[]};
   const P=p.getAttribute('POSITION'),N=p.getAttribute('NORMAL'),I=p.getIndices(),b=g.pos.length/3;const v=[];
   for(let j=0;j<P.getCount();j++){P.getElement(j,v);g.pos.push(M[0]*v[0]+M[4]*v[1]+M[8]*v[2]+M[12]-pv[0],M[1]*v[0]+M[5]*v[1]+M[9]*v[2]+M[13]-pv[1],M[2]*v[0]+M[6]*v[1]+M[10]*v[2]+M[14]-pv[2]);
    N.getElement(j,v);const q=[M[0]*v[0]+M[4]*v[1]+M[8]*v[2],M[1]*v[0]+M[5]*v[1]+M[9]*v[2],M[2]*v[0]+M[6]*v[1]+M[10]*v[2]],l=Math.hypot(...q)||1;g.nor.push(q[0]/l,q[1]/l,q[2]/l);g.w.push(wOf(j))}
   const J=split&&p.getAttribute('JOINTS_0'),We=split&&p.getAttribute('WEIGHTS_0'),e1=[],e2=[],vc=j=>{J.getElement(j,e1);We.getElement(j,e2);let m=0;for(let q=1;q<4;q++)if(e2[q]>e2[m])m=q;return cls(e1[m])};const nn=I?I.getCount():P.getCount();for(let j=0;j<nn;j+=3){const t=[0,1,2].map(q=>I?I.getScalar(j+q):j+q);if(split&&vc(t[0])!==part)continue;g.idx.push(...t.map(q=>b+q))}
   }}
 for(const q in G)if(!G[q].idx.length)delete G[q];if(!Object.keys(G).length)continue;
 for(const g of Object.values(G)){const m=new Map(),rp=[],rn=[],rw=[],re=new Uint32Array(g.pos.length/3);for(let j=0;j<re.length;j++){const a=j*3,key=[0,1,2].map(q=>Math.round(g.pos[a+q]*3000)).join()+g.w[j]+'|'+[0,1,2].map(q=>Math.round(g.nor[a+q]*(lod?4:12))).join();let q=m.get(key);if(q===undefined){q=rp.length/3;m.set(key,q);rp.push(g.pos[a],g.pos[a+1],g.pos[a+2]);rn.push(g.nor[a],g.nor[a+1],g.nor[a+2]);rw.push(g.w[j])}re[j]=q}g.idx=g.idx.map(i=>re[i]);g.pos=rp;g.nor=rn;g.w=rw}
 for(const g of Object.values(G))tot+=g.idx.length/3;const ratio=Math.min(1,target/tot);
 const pos=[],nor=[],col=[],idx=[],whl=[];let bb=[1e9,1e9,1e9,-1e9,-1e9,-1e9];
 for(const[nm,g]of Object.entries(G)){let ix=new Uint32Array(g.idx);
  if(ratio<1){const r=/rubber|dark|chrome|trim|upholst/i.test(nm)?ratio*(lod?.55:.62):/head|tail|glass|gloss|grille|insert/i.test(nm)?(lod?.18:1):ratio*(lod?1.6:1.55);const t=Math.floor(ix.length*Math.min(1,r)/3)*3;
   const at=new Float32Array(g.nor);ix=S.simplifyWithAttributes(ix,new Float32Array(g.pos),3,at,3,lod?[.04,.04,.04]:[.25,.25,.25],null,t,lod?.08:.012,['Prune','Permissive'])[0]}
  const map=new Map();for(const v of ix){let q=map.get(v);if(q===undefined){q=pos.length/3;map.set(v,q);pos.push(g.pos[v*3],g.pos[v*3+1],g.pos[v*3+2]);nor.push(g.nor[v*3],g.nor[v*3+1],g.nor[v*3+2]);whl.push(g.w[v]);col.push(...g.c.slice(0,3).map(x=>Math.min(255,Math.round(Math.pow(x,1/2.2)*255))),g.i);
    for(let a=0;a<3;a++){bb[a]=Math.min(bb[a],pos[q*3+a]);bb[a+3]=Math.max(bb[a+3],pos[q*3+a])}}idx.push(q)}}
 // binary: header nv,ni ; pos int16 mm-ish, normal int8, col u8, idx u16
 const nv=pos.length/3,ni=idx.length;if(nv>65535)throw k;const sc=Math.max(...bb.map(Math.abs))/32767;
 const b=Buffer.alloc(16+nv*6+nv*4+nv*4+ni*2);b.writeUInt32LE(nv,0);b.writeUInt32LE(ni,4);b.writeFloatLE(sc,8);let o=16;
 for(const p of pos){b.writeInt16LE(Math.round(p/sc),o);o+=2}
 for(let j=0;j<nv;j++){for(let a=0;a<3;a++)b.writeInt8(Math.round(nor[j*3+a]*127),o++);b.writeInt8(whl[j],o++)}
 for(const c of col)b.writeUInt8(c,o++);for(const x of idx){b.writeUInt16LE(x,o);o+=2}
 fs.writeFileSync(O+k+(part?'_'+part:'')+'.bin',b);console.log(k+part,'tris',tot|0,'->',ni/3,'verts',nv,b.length,'bb',bb.map(x=>x.toFixed(2)).join(' '));
}
}