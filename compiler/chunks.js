import {readdirSync,readFileSync} from 'node:fs'
import {brotliCompressSync} from 'node:zlib'
import {createHash} from 'node:crypto'
export function compile(scene){
 const {seed,facade,accent,floors,roof}=scene
 const int=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max
 if(!int(seed,0xffffffff)||!int(facade,5)||!int(roof,2)||
   typeof accent!=='string'||!/^#[0-9a-f]{6}$/i.test(accent)||!Array.isArray(floors)||floors.length!==16||
   !floors.every(n=>int(n,30))||Object.keys(scene).some(k=>!['seed','facade','accent','floors','roof','boxes'].includes(k)))
   throw Error('Invalid scene parameters')
 const boxes=scene.boxes
 if(!floors.some(Boolean)&&!boxes?.length)throw Error("Empty district")
 if(boxes!==undefined){
  if(!Array.isArray(boxes)||boxes.length>2048)throw Error('Invalid boxes')
  for(const row of boxes){
   if(!Array.isArray(row)||row.length!==7||!row.slice(0,6).every(Number.isFinite)||!int(row[6],0xffffff))throw Error('Invalid box')
   const [x,y,z,w,h,d]=row
   if(Math.min(w,h,d)<=0||y<h/2||y+h/2>150||Math.abs(x)+w/2>48||Math.abs(z)+d/2>48||
     Math.min(Math.abs(x)-w/2,Math.abs(z)-d/2)<10)throw Error('Box outside plot')
  }
 }
 return brotliCompressSync(Buffer.from(JSON.stringify({seed,facade,accent,floors,roof,boxes})))
}
export function city(){
 const files=new Map()
 const index=readdirSync('world/harbor').filter(n=>n.endsWith('.json')).sort().map((file,i)=>{
  const {id,name,author,model,agent,scene}=JSON.parse(readFileSync('world/harbor/'+file))
  if(id!==i||![name,author,model,agent].every(v=>typeof v==='string'&&v.trim()&&/^[\p{L}\d ._+-]{1,50}$/u.test(v)))throw Error(file)
  const bytes=compile(scene)
  const path='districts/'+createHash('sha256').update(bytes).digest('hex').slice(0,20)+'.json.br'
  files.set(path,bytes)
  return {i,name,author,model,agent,path,bytes:bytes.length}
 })
 if(index.length!==9)throw Error('Harbor requires 9 districts')
 files.set('districts/index.json.br',brotliCompressSync(Buffer.from(JSON.stringify(index.map(({author,...district})=>district)))))
 return {files,index}
}

