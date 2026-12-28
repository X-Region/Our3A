import {MeshoptDecoder as decoder} from 'three/addons/libs/meshopt_decoder.module.js'
import fs from 'node:fs'
import {fits} from '../../game/rig.js'
await decoder.ready
for(const [id,profile] of Object.entries(fits)){
 const f=fs.readFileSync('public/avatars/'+id+'.glb'),n=f.readUInt32LE(12),a=JSON.parse(f.subarray(20,20+n))
 if(a.meshes.length!==1||a.meshes[0].primitives.length!==1||a.meshes[0].primitives[0].attributes.POSITION!==0||a.accessors[0].max[1]!==16383)
  throw Error(id+' requires a single normalized gltfpack mesh, Y up, height as its longest extent')
 const fetch=i=>{
 const e=a.bufferViews[a.accessors[i].bufferView].extensions.EXT_meshopt_compression
 if(e.byteStride!==(i===0?8:2))throw Error(id+" unsupported packing")
 const b=new Uint8Array(e.count*e.byteStride)
 decoder.decodeGltfBuffer(b,e.count,e.byteStride,f.subarray(n+28+e.byteOffset,n+28+e.byteOffset+e.byteLength),e.mode,e.filter)
 return new Uint16Array(b.buffer)
 }
 const v=fetch(0),k=1.96/16383,max=a.accessors[0].max
 const arr=[]
 for(let j=0;j<v.length;j+=4)arr.push([(v[j+2]-max[2]/2)*k-profile.at(-1),v[j+1]*k,(max[0]/2-v[j])*k])
 fs.writeFileSync(process.argv[2]+'/'+id+'.json',JSON.stringify([arr,Array.from(fetch(a.meshes[0].primitives[0].indices)),profile]))
}

