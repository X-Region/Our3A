import test from 'node:test'
import assert from 'node:assert/strict'
import {brotliDecompressSync} from 'node:zlib'
import {city,compile} from '../compiler/chunks.js'
import {build} from '../sdk/build.js'
import {challenge} from '../game/challenge.js'
import {Scene,Vector3} from 'three'

test('each district expands deterministically without occupying the central roads',()=>{
 const {files,index}=city()
 assert.equal(index.length,9)
 for(const block of index){
  const bytes=files.get(block.path)
  assert.equal(bytes.length,block.bytes)
  const scene=JSON.parse(brotliDecompressSync(bytes))
  assert.deepEqual(compile(scene),bytes)
  const run=()=>{
   const shapes=[]
   build(scene,block.i,{facades:[],signs:[],shape(...args){shapes.push(args)}})
   return shapes
  }
  const shapes=run()
  assert.ok(shapes.length>300)
  assert.deepEqual(shapes,run())
  for(const [x,y,z,w,h,d] of shapes){
   const dx=Math.abs(x-(block.i%3-1)*96),dz=Math.abs(z-(Math.floor(block.i/3)-1)*96)
   assert.ok(dx-w/2>=10&&dz-d/2>=10&&dx+w/2<=48&&dz+d/2<=48)
  }
  assert.throws(()=>compile({...scene,floors:[]}))
  assert.throws(()=>compile({...scene,script:'test'}))
 }
})
test('rally checkpoints must be crossed in order',()=>{
 const root=new Scene()
 let finished=false
 const run=challenge(root,(_,win)=>{finished=win})
 run.start()
 run.update(new Vector3(98,0,29),1)
 assert.ok(!finished)
 for(const [x,z] of [[2,-26],[2,-77],[48,-94],[98,-42],[98,29]])run.update(new Vector3(x,0,z),1)
 assert.ok(finished)
 assert.equal(root.children[0].visible,false)
})

test('custom pieces count toward scene bytes and respect plot boundaries',()=>{
 const {index,files}=city()
 const s=JSON.parse(brotliDecompressSync(files.get(index[4].path)))
 const bytes=compile({...s,boxes:[[15,3,17,2,6,2,0xff9944]]})
 assert.notDeepEqual(bytes,compile({...s,boxes:undefined}))
 assert.throws(()=>compile({...s,boxes:[[1,3,17,2,6,2,0xff9944]]}))
 assert.throws(()=>compile({...s,boxes:[[48,3,17,2,6,2,0xff9944]]}))
})

