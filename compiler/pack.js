import {mkdirSync,writeFileSync} from 'node:fs'
import {brotliDecompressSync} from 'node:zlib'
import {city} from './chunks.js'

const slot=process.argv[2]
if(!/^0[1-9]$/.test(slot))throw Error('Usage: npm run pack -- 05')
const {index,files}=city()
const {i,name,author,model,agent,path,bytes}=index[Number(slot)-1]
const scene=JSON.parse(brotliDecompressSync(files.get(path)))
const out='outbox/'+slot+'.json'
mkdirSync('outbox',{recursive:true})
writeFileSync(out,JSON.stringify({id:i,name,author,model,agent,scene},null,2)+'\n')
console.log(out, author, model, agent, bytes+' B', path)
