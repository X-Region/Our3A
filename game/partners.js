export function partners(show,modal){
 const footer=document.querySelector('#partners')
 const observer=new IntersectionObserver(entries=>{
  if(!entries.some(e=>e.isIntersecting))return
  observer.disconnect()
  load()
 },{rootMargin:'200px'})
 observer.observe(footer)
 async function load(){
  const status=footer.querySelector('#load-partners')
  status.textContent=''
  try{
   const response=await fetch('/api/partners',{signal:AbortSignal.timeout(9000)})
   if(!response.ok)throw Error()
   for(const entry of await response.json()){
    const url=new URL(entry.url)
    if(url.protocol!=='https:')continue
    const sponsor=entry.kind==='sponsor'
    const a=document.createElement('a')
    a.href=url.href;a.target='_blank';a.rel='noopener noreferrer'+(sponsor?' sponsored':'')
    if(entry.logo?.startsWith('data:image/webp;base64,')){
     const img=new Image()
     img.src=entry.logo;img.alt='';a.append(img)
    }
    const title=document.createElement('span')
    title.textContent=entry.name
    if(!sponsor){
     const host=document.createElement('small')
     host.textContent=url.hostname
     title.append(host)
    }
    a.append(title,' ↗')
    footer.querySelector(sponsor?'#sponsors':'#friends').append(a)
   }
  }catch{
   const retry=document.createElement('button')
   retry.textContent='合作名单暂时无法加载，点击重试'
   retry.onclick=load;status.append(retry)
  }
 }
 for(const button of footer.querySelectorAll('[data-register]'))button.onclick=()=>{
  const kind=button.dataset.register
  show(kind==='sponsor'?'登记赞助商':'登记友情链接',document.querySelector('#partner-form').innerHTML)
  const form=modal.querySelector('#registration'),fields=form.elements
  const img=form.querySelector('img'),status=form.querySelector('output'),submit=form.querySelector('button')
  fields.name.oninput=()=>form.querySelector('strong').textContent=fields.name.value.trim()||'展示预览'
  let logo=null
  fields.file.onchange=async()=>{
   const file=fields.file.files[0]
   logo=null;img.hidden=true;status.textContent=''
   if(!file)return
   submit.disabled=true;fields.file.disabled=true
   try{
    if(file.size>2*1024*1024||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error()
    const bitmap=await createImageBitmap(file)
    const canvas=document.createElement('canvas')
    const scale=Math.min(1,480/bitmap.width,192/bitmap.height)
    canvas.width=Math.max(1,Math.round(bitmap.width*scale))
    canvas.height=Math.max(1,Math.round(bitmap.height*scale))
    canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height)
    bitmap.close()
    logo=canvas.toDataURL('image/webp',.93)
    if(logo.length>190000)throw Error()
    img.src=logo;img.hidden=false
   }catch{logo=null;fields.file.value='';status.textContent='图片无法读取或过大，请重新选择。'}
   finally{submit.disabled=false;fields.file.disabled=false}
  }
  form.onsubmit=async e=>{
   e.preventDefault()
   if(submit.disabled)return
   submit.disabled=true;status.textContent='正在提交…'
   try{
    const body={kind,logo,name:fields.name.value,url:fields.url.value,contact:fields.contact.value,consent:fields.consent.checked}
    const response=await fetch('/api/partners',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(12000)})
    const result=await response.json()
    if(!response.ok){status.textContent=result.error||'提交失败';return}
    if(form.isConnected&&modal.open)show('登记已收到','<p>中心组确认后，你的登记信息会展示在首页底部。联系方式不会公开。</p>')
   }catch{status.textContent='登记服务暂时不可用，请稍后重试。'}
   finally{submit.disabled=false}
  }
 }
}
