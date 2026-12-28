import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {checkSubmission,district,verifyTree} from '../compiler/contribution.js'
test('refuse extra files, file replacements and symlinks',()=>{
 const old={path:'01.json',mode:'100644',sha:'a'},next={...old,sha:'b'}
 const verify=tree=>verifyTree({tree:[old]},{tree},old.path,true)
 assert.equal(verify([next]),'b')
 for(const tree of [[],[next,old],[{...next,mode:'120000'}],[{...next,path:'code.js'}],[{...next,size:262145}]])assert.throws(()=>verify(tree))
})
test('PR identity, shape, and actual scene change required',()=>{
 const old=JSON.parse(readFileSync(district(1)))
 const next={...old,author:'alice'}
 const submit=data=>checkSubmission(1,'alice',old,JSON.stringify(data))
 assert.throws(()=>submit(next))
 next.scene={...old.scene,seed:12}
 assert.ok(submit(next).bytes>0)
 for(const patch of [{author:'bob'},{id:1},{model:'<script>'},{code:'x'},{scene:{...next.scene,accent:['#ffffff']}}])assert.throws(()=>submit({...next,...patch}))
})
