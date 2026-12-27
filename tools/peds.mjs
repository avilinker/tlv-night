import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {MeshoptSimplifier} from 'meshoptimizer';import * as F from '@gltf-transform/functions';import {createRequire} from 'module';
const sharp=createRequire('/opt/npm-tools/node_modules/')('sharp');
await MeshoptSimplifier.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);const O='/home/claude/tlv-night/public/models/';
for(const n of process.argv[2]?process.argv.slice(2):['rider','p1','p2','p3','p4','p5','p6','p7','p8','p9','p10']){
 const d=await io.read(/^r/.test(n)?`out/${n}/${n}/${n}.glb`:`out/${n}/${n}.glb`);const drop=/teeth|tongue|eyelash|mouth|camera|laces|rivet|buckle|stitch|barbell|dumbbell|kettle|sunglass|watch face|skin details|drawstring/i;
 for(const m of d.getRoot().listMeshes())for(const p of m.listPrimitives())if(drop.test(p.getMaterial()?.getName()||''))p.dispose();
 for(const m of d.getRoot().listMaterials()){m.setNormalTexture(/^r/.test(n)?m.getNormalTexture():null);m.setOcclusionTexture(null);m.setMetallicRoughnessTexture(null);if(m.getRoughnessFactor()<.5)m.setRoughnessFactor(.6);if(!/hair|brow|beard|visor/i.test(m.getName()))m.setAlphaMode('OPAQUE')
  // colour palette into flat materials
 }
 const r=/^r/.test(n)?.5:.33;
 await d.transform(F.prune(),F.dedup(),F.palette({min:2}),F.join({keepNamed:false}),F.weld(),F.simplify({simplifier:MeshoptSimplifier,ratio:r,error:.004}),F.resample(),F.prune({keepExtras:false}),F.textureCompress({encoder:sharp,targetFormat:'webp',resize:/^r/.test(n)?[1024,1024]:[512,512],quality:82}),F.quantize({quantizePosition:14}));
 await io.write(O+n+'.glb',d);let t=0,pr=0;for(const m of d.getRoot().listMeshes())for(const p of m.listPrimitives()){t+=p.getIndices().getCount()/3;pr++}
 console.log(n,'tris',t,'prims',pr,d.getRoot().listAnimations().map(a=>a.getName()).join(','),(await io.writeBinary(d)).length)}
