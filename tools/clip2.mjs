// Rider on foot: walk, run and carry clips as compact JSON tracks for the existing rider skeleton.
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import * as F from '@gltf-transform/functions';import fs from 'fs';
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS),f=process.argv[2],d=await io.read(f),out={};
await d.transform(F.resample({tolerance:.0012}));
const old=await io.read('out/rider/rider/rider.glb').catch(()=>null);const have=old&&new Set(old.getRoot().listNodes().map(n=>n.getName()));let miss=new Set();
for(const a of d.getRoot().listAnimations()){const T=[];for(const c of a.listChannels()){const p=c.getTargetPath(),n=c.getTargetNode().getName();if(p=='scale')continue;if(have&&!have.has(n)){miss.add(n);continue}const s=c.getSampler(),i=s.getInput(),o=s.getOutput(),e=[],t=[],v=[];if(p=='translation'&&!/hips|root|pelvis/i.test(n))continue;for(let k=0;k<i.getCount();k++){t.push(+i.getScalar(k).toFixed(3));o.getElement(k,e);v.push(...e.map(x=>+x.toFixed(3)))}
 const z=o.getElementSize();let flat=true;for(let k=z;k<v.length;k++)if(Math.abs(v[k]-v[k%z])>.004)flat=false;if(flat){t.length=1;v.length=z}T.push({n:n+'.'+({rotation:'quaternion',translation:'position'})[p],t,v})}
 out[a.getName()]=T;console.log(a.getName(),T.length,Math.max(...T.map(x=>x.t.at(-1))))}
fs.writeFileSync(process.argv[3],JSON.stringify(out));console.log(fs.statSync(process.argv[3]).size,'missing',[...miss].slice(0,6),out.Walk?.map(x=>x.n).slice(0,8))
