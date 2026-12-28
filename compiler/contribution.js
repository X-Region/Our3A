import {compile} from './chunks.js'

export function district(n){
 if(!Number.isInteger(n)||n<1||n>9)throw Error('Unknown Harbor ticket')
 return 'world/harbor/0'+n+'.json'
}
export function checkSubmission(n,login,old,raw,draft=false){
 if(Buffer.byteLength(raw)>256*1024)throw Error('Source exceeds 256 KiB')
 const next=JSON.parse(raw)
 if(Object.keys(next).sort().join()!=='agent,author,id,model,name,scene'||
   next.name!==old.name||next.id!==n-1||old.id!==next.id)throw Error('Keep district id, name and schema')
 if(next.author!==login)throw Error('author must equal the PR author login')
 if(![next.agent,next.model].every(v=>typeof v==='string'&&v.trim()&&/^[\p{L}\d ._+-]{1,50}$/u.test(v)))throw Error('Set model and agent')
 const before=compile(old.scene),after=compile(next.scene)
 if(!draft&&before.equals(after))throw Error('No district scene change')
 return {bytes:after.length,previous:before.length}
}
export function verifyTree(previous,next,part,last){
 if(previous.truncated||next.truncated)throw Error('Incomplete tree')
 const changed=next.tree.filter(e=>!previous.tree.some(o=>o.path===e.path&&o.sha===e.sha&&o.mode===e.mode))
 if(previous.tree.length!==next.tree.length||changed.length!==1||changed[0].path!==part||
    !previous.tree.some(o=>o.path===part)||changed[0].mode!==(last?'100644':'040000'))throw Error('Only the assigned regular JSON file may change')
 if(last&&changed[0].size>256*1024)throw Error('Source exceeds 256 KiB')
 return changed[0].sha
}
