export function stream(index,install,report){
 const cache=new Map()
 async function load(i){
  const {path,bytes}=index[i]
  const res=await fetch('/'+path)
  if(!res.ok||res.headers.get('content-encoding')!=='br'||Number(res.headers.get('content-length'))!==bytes)throw Error('区块响应异常')
  const recipe=await res.json()
  install(i,recipe)
  report(i,bytes)
 }
 return id=>{
  for(let i=0;i<index.length;i++){
   const distance=Math.abs(i%3-id%3)+Math.abs(Math.floor(i/3)-Math.floor(id/3))
   if(distance>1||cache.has(i))continue
   cache.set(i,load(i).catch(err=>{console.error(err);cache.delete(i);report(i,0)}))
  }
 }
}
