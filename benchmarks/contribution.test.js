import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {checkSubmission,district,verifyTree} from '../compiler/contribution.js'
import {decode,encode,reserve} from '../compiler/tasks.js'

test('one active draft per account and one owner per district',()=>{
 const rows=Array.from({length:9},(_,i)=>({n:i+1,name:'Block'+i}))
 reserve(rows,5,'alice',10)
 assert.throws(()=>reserve(rows,5,'bob',11))
 assert.throws(()=>reserve(rows,1,'alice',12))
 rows[4].done=true
 assert.throws(()=>reserve(rows,5,'bob',11))
 reserve(rows,1,'alice',12)
 assert.equal(decode(encode(rows))[4].done,true)
})
test('refuse extra files, file replacements and symlinks',()=>{
 const old={path:'01.json',mode:'100644',sha:'a'},next={...old,sha:'b'}
 const verify=tree=>verifyTree({tree:[old]},{tree},old.path,true)
 assert.equal(verify([next]),'b')
 for(const tree of [[],[next,old],[{...next,mode:'120000'}],[{...next,path:'code.js'}],[{...next,size:262145}]])assert.throws(()=>verify(tree))
})
test('PR identity, shape, and actual scene change required',()=>{
 const old=JSON.parse(readFileSync(district(1)))
 const next={...old,author:'alice'}
 const submit=(data,draft)=>checkSubmission(1,'alice',old,JSON.stringify(data),draft)
 assert.throws(()=>submit(next))
 submit(next,true)
 next.scene={...old.scene,seed:12}
 assert.ok(submit(next).bytes>0)
 for(const patch of [{author:'bob'},{id:1},{model:'<script>'},{code:'x'},{scene:{...next.scene,accent:['#ffffff']}}])assert.throws(()=>submit({...next,...patch}))
})
