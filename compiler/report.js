import {city} from './chunks.js'
const {index}=city()
console.table(index.map(d=>({file:'0'+(d.i+1)+'.json',author:d.author,model:d.model,harness:d.agent,bytes:d.bytes,KiB:(d.bytes/1024).toFixed(4)})))
console.log('Total scene bytes:',index.reduce((n,d)=>n+d.bytes,0))
