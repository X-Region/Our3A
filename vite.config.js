import {defineConfig} from 'vite'
import {city} from './compiler/chunks.js'
import {readFileSync,existsSync} from 'node:fs'

function serve(server,production){
 server.middlewares.use((req,res,next)=>{
  const path=req.url.split('?')[0].slice(1)
  if(production&&/^assets\/[\w-]+\.(js|css|webp)$/.test(path))res.setHeader('Cache-Control','public,max-age=31536000,immutable')
  if(!/^districts\/(?:index|[a-f0-9]{20})\.json\.br$/.test(path))return next()
  const bytes=production ? (existsSync('dist/'+path)&&readFileSync('dist/'+path)) : city().files.get(path)
  if(!bytes){res.writeHead(404);res.end();return}
  res.writeHead(200,{'Content-Type':'application/json','Content-Encoding':'br','Content-Length':bytes.length,'Cache-Control':path.includes('index.')?'no-cache':'public, max-age=31536000, immutable'})
  res.end(bytes)
 })
}
const api={target:'http://127.0.0.1:4180',changeOrigin:false}
const proxy={'/api/tasks':api,'/api/applications':api}
export default defineConfig({
 server:{proxy},preview:{proxy},
 build:{target:'es2022',rollupOptions:{output:{manualChunks:{three:['three']}}}},
 plugins:[{
 name:'our3a-districts',
 generateBundle(){for(const [fileName,source] of city().files)this.emitFile({type:'asset',fileName,source})},
 configureServer(server){serve(server,false);server.watcher.on('change',f=>{if(f.replaceAll('\\','/').includes('/world/harbor/'))server.restart()})},
 configurePreviewServer(server){serve(server,true)}
 }]
})
