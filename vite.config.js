import {defineConfig} from 'vite'
import {city} from './compiler/chunks.js'
import {readFileSync,existsSync} from 'node:fs'

function serve(server,production){
 // Only direct requests to a loopback-bound local Vite server can skip sign-in.
 const host=(production?server.config.preview:server.config.server).host
 const local=process.env.OUR3A_REQUIRE_LOGIN!=='1'&&[undefined,'localhost','127.0.0.1','::1'].includes(host)
 server.httpServer.prependListener('upgrade',req=>{
  delete req.headers['x-our3a-preview']
  if(req.url==='/api/world'&&localRequest(req))req.headers['x-our3a-preview']='1'
 })
 const localRequest=req=>local&&['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)
   &&/^(localhost|127\.0\.0\.1|\[::1\])(:[0-9]+)?$/.test(req.headers.host||'')
   &&!Object.keys(req.headers).some(k=>k==='forwarded'||k.startsWith('x-forwarded-'))
 server.middlewares.use(async(req,res,next)=>{
  const test=localRequest(req)
  if(test&&req.url==='/api/auth/session'){
   res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'})
   res.end(JSON.stringify({authenticated:true,local:true}));return
  }
  const path=req.url.split('?')[0].slice(1)
  if(production&&/^assets\/[\w-]+\.(js|css|webp)$/.test(path))res.setHeader('Cache-Control','public,max-age=31536000,immutable')
  if(!/^districts\/(?:index|[a-f0-9]{20})\.json\.br$/.test(path))return next()
  if(!test&&!path.endsWith('/index.json.br')){
   let allowed=false
   try{
    const session=await fetch(api.target+'/api/auth/session',{headers:{cookie:req.headers.cookie||''},signal:AbortSignal.timeout(3000)})
    allowed=session.ok&&(await session.json()).authenticated===true
   }catch{}
   if(!allowed){res.writeHead(401);res.end();return}
  }
  const bytes=production ? (existsSync('dist/'+path)&&readFileSync('dist/'+path)) : city().files.get(path)
  if(!bytes){res.writeHead(404);res.end();return}
  res.writeHead(200,{'Content-Type':'application/json','Content-Encoding':'br','Content-Length':bytes.length,'Cache-Control':path.includes('index.')?'no-cache':'private, no-store'})
  res.end(bytes)
 })
}
const api={target:'http://127.0.0.1:4180',changeOrigin:false}
const proxy={'/api/partners':api,'/api/world':{...api,ws:true},'/api/auth':api,'/api/tasks':api,'/api/applications':api}
export default defineConfig({
 server:{proxy},preview:{proxy},
 build:{target:'es2022',rollupOptions:{output:{manualChunks:{three:['three']}}}},
 plugins:[{
 name:'our3a-districts',
 generateBundle(){for(const [fileName,source] of city().files)this.emitFile({type:'asset',fileName,source})},
 configureServer(server){serve(server,false);server.watcher.on('change',f=>{if(f.replaceAll('\\','/').includes('/world/harbor/'))server.ws.send({type:'full-reload'})})},
 configurePreviewServer(server){serve(server,true)}
 }]
})
