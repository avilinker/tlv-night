// Everyday pedestrians: merge each garment into one material, thin out the geometry, shrink textures.
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {MeshoptSimplifier} from 'meshoptimizer';import * as F from '@gltf-transform/functions';import {createRequire} from 'module';
const sharp=createRequire('/opt/npm-tools/node_modules/')('sharp');await MeshoptSimplifier.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS),O=process.argv[2];
const drop=/teeth|tongue|eyelash|mouth|camera|laces|rivet|buckle|topstitch|gathered|drawstring|skin details|phone|epaulette|crease|horsebit|chest pocket|pocket flap|collar facing/i;
const K=[['Top',/tee|shirt|blouse|tank|peplum|sleeve|collar|uniform (?!trous)|buttons/i],['Pants',/jeans|trouser|pants|shorts|skirt/i],['Shoes',/sneaker|loafer|oxford|sandal|heel|shoe/i],['Hair',/^hair|beard/i]];
for(let n=1;n<=12;n++){const d=await io.read(`o2/n${n}.glb`),B={};
 for(const m of d.getRoot().listMeshes())for(const p of m.listPrimitives()){const nm=p.getMaterial().getName();if(drop.test(nm)){p.dispose();continue}const k=K.find(q=>q[1].test(nm));if(!k)continue;const c=p.getIndices().getCount(),b=B[k[0]]??={c:0,p:[]};b.p.push(p);if(c>b.c&&(p.getMaterial().getBaseColorTexture()||!b.m)){b.c=c;b.m=p.getMaterial()}}
 for(const k in B){for(const p of B[k].p)p.setMaterial(B[k].m);B[k].m.setName(k)}
 for(const m of d.getRoot().listMaterials()){if(!/Top|Pants/.test(m.getName()))m.setNormalTexture(null);m.setOcclusionTexture(null);m.setMetallicRoughnessTexture(null);if(m.getRoughnessFactor()<.55)m.setRoughnessFactor(.6);m.setMetallicFactor(0);if(/hair|brow/i.test(m.getName())){m.setAlphaMode('MASK');m.setAlphaCutoff(.5)}else m.setAlphaMode('OPAQUE')}
 let t0=0;for(const m of d.getRoot().listMeshes())for(const p of m.listPrimitives())t0+=p.getIndices().getCount()/3;
 for(const m of d.getRoot().listMeshes())for(const p of m.listPrimitives())for(const x of p.listSemantics())if(!/^(POSITION|NORMAL|TEXCOORD_0|JOINTS_0|WEIGHTS_0)$/.test(x))p.setAttribute(x,null);
 await d.transform(F.prune(),F.dedup(),F.weld());
 { // every primitive that shares a material becomes one draw
  const G={},N=d.getRoot().listNodes().filter(n=>n.getMesh()),sk=new Set(N.map(n=>n.getSkin()));if(n==1)console.log('nodes',N.length,'skins',sk.size,N.map(n=>n.getWorldMatrix().map(v=>+v.toFixed(2)).join()).filter((v,i,a)=>a.indexOf(v)==i));
  for(const nd of N)for(const p of nd.getMesh().listPrimitives()){let k=p.getMaterial().getName();if(/Handbag|Backpack/.test(k))k='Bag';(G[k]??=[]).push([p,nd])}
  for(const k in G){const L=G[k];if(k=='Bag')L[0][0].getMaterial().setName('Bag');if(L.length<2)continue;const A={},I=[];let base=0;for(const[p]of L){const c=p.getAttribute('POSITION').getCount();for(const x of['POSITION','NORMAL','TEXCOORD_0','JOINTS_0','WEIGHTS_0']){const q=p.getAttribute(x),z=q?q.getElementSize():2,o=A[x]??={z,v:[]},e=[];for(let i=0;i<c;i++){if(q)q.getElement(i,e);for(let j=0;j<z;j++)o.v.push(q?e[j]:0)}}for(const i of p.getIndices().getArray())I.push(i+base);base+=c}
   const buf=d.getRoot().listBuffers()[0],P=d.createPrimitive().setMaterial(L[0][0].getMaterial()).setIndices(d.createAccessor().setType('SCALAR').setArray(new Uint32Array(I)).setBuffer(buf));for(const x in A)P.setAttribute(x,d.createAccessor().setType(A[x].z==2?'VEC2':A[x].z==3?'VEC3':'VEC4').setArray(x=='JOINTS_0'?new Uint8Array(A[x].v):new Float32Array(A[x].v)).setBuffer(buf));const M=L[0][1].getMesh();for(const[p]of L)p.dispose();M.addPrimitive(P)}
 }
 await d.transform(F.prune(),F.weld());
 const T={Top:[2300,.008],Pants:[2200,.008],Shoes:[900,.02],Hair:[1700,.01],Bag:[700,.02]};
 for(const m of d.getRoot().listMeshes()){const C={};for(const p of m.listPrimitives()){const k=p.getMaterial().getName();C[k]=(C[k]||0)+p.getIndices().getCount()/3}for(const p of m.listPrimitives()){const k=p.getMaterial().getName(),q=T[k]||(/^(Skin|Eye)/.test(k)?0:[500,.02]);if(q&&C[k]>q[0])F.simplifyPrimitive(p,{simplifier:MeshoptSimplifier,ratio:q[0]/C[k],error:q[1]})}}
 await d.transform(F.resample(),F.prune({keepExtras:false}),F.textureCompress({encoder:sharp,targetFormat:'webp',resize:[512,512],quality:80}),F.quantize({quantizePosition:14}));
 let t=0,q=[];for(const m of d.getRoot().listMeshes())for(const p of m.listPrimitives()){t+=p.getIndices().getCount()/3;q.push(p.getMaterial().getName()+(p.getIndices().getCount()/3))}const b=await io.writeBinary(d);(await import('fs')).writeFileSync(O+`/p${n}.glb`,b);console.log(n,t0,'->',t,q.join(' '),b.length)}
