import {partners} from './partners.js'
import {construction} from './construction.js'
async function session(){
 try{
  const response=await fetch('/api/auth/session',{cache:'no-store',signal:AbortSignal.timeout(5000)})
  if(response.ok)return await response.json()
 }catch{}
 return {}
}
import {network} from './network.js'
const index=await fetch('/districts/index.json.br').then(r=>r.json())
const $=q=>document.querySelector(q)
const state={likes:[]}
const blocks=index.map(b=>({...b,author:null,size:b.bytes/1024,like:0,tip:0}))
let authorsAvailable=false
function updateCredits(jobs){
 authorsAvailable=true
 state.likes=[]
 for(const b of blocks){
  const job=jobs.find(j=>j.n===b.i+1&&j.state==='done')
  b.author=job&&/^[a-zA-Z0-9][a-zA-Z0-9-]{0,38}$/.test(job.owner)?job.owner:null
  b.like=job?.likes||0
  if(job?.liked)state.likes.push(b.i)
 }
 hud();board()
}
const received=new Map()
function report(i,n){
 received.set(i,n)
 if(i===active)hud()
}
function progress(text,finished,pos){
 $('#race').textContent=!text?'▶ 街区挑战':finished?text+' · 再跑':'×　'+text
 $('#race').classList.toggle('racing',!!pos)
 $('#target').hidden=!pos
 if(pos)$('#target').style.cssText='left:'+(50+pos.x/2.88)+'%;top:'+(50+pos.z/2.88)+'%'
}
let mapX=50,mapZ=50,mapAngle=0,active=4,tab=0,timer,game
const modal=$('dialog'),panel=$('#panel')
const avatar=n=>{
 if(!n)return '<span class="avatar">＋</span>'
 return '<span class="avatar">'+n[0].toUpperCase()+'<img alt="" referrerpolicy="no-referrer" src="https://avatars.githubusercontent.com/'+n+'?s=96"></span>'
}
document.addEventListener('error',e=>{
 if(e.target.matches?.('.avatar img'))e.target.remove()
},true)
const credit=b=>b.author?'@'+b.author:authorsAvailable?'待建设':'暂无署名'
const likes=b=>b.like,tips=b=>b.tip
const code=b=>'BAY / 0'+(b.i+1)
function hud(){
 let b=blocks[active]
 $('#creator').disabled=!b.author
 $('#like').disabled=!b.author
 $('#network').textContent='BROTLI  /  '+(received.has(active)?received.get(active)?b.bytes+' B':'加载失败':'加载中')
 $('#name').textContent=b.name;$('#code').textContent='HARBOR CITY　 /　 0'+(active+1)
 $('#creator').innerHTML=avatar(b.author)+' '+credit(b)+' <small> · '+(b.author?b.model+' / '+b.agent+'　':'')+b.size.toFixed(3)+' KiB</small>'
 $('#like').innerHTML=(state.likes.includes(active)?'♥ ':'♡ ')+likes(b).toLocaleString('en-US')
 $('#like').classList.toggle('liked',state.likes.includes(active))
}
function move(i,v,x,z,yaw){
 if(i!==active){active=i;hud()}
 $('#speed').textContent=String(v).padStart(3,'0');$('#meter').style.width=Math.min(100,3+v/1.23)+'%'
 mapX=50+x/2.88;mapZ=50+z/2.88;mapAngle=-yaw
 $('#pointer').style.cssText='left:'+(50+x/2.88)+'%;top:'+(50+z/2.88)+'%;transform:translate(-50%,-50%) rotate('+(-yaw)+'rad)'
}
function notify(msg){
 clearTimeout(timer);$('#toast').textContent=msg;$('#toast').style.display='block'
 timer=setTimeout(()=>$('#toast').style.display='none',2100)
}
const labels=['区块榜','开发者榜','模型榜','Harness 榜','打赏收入榜','赞助榜']
function board(){
 $('#tabs').innerHTML=labels.map((n,i)=>'<button data-tab="'+i+'" class="'+(i===tab?'selected':'')+'">'+n+'</button>').join('')
 let money=tab>=4
 $('#rule').textContent=(money?'按累计'+(tab===4?'收到':'送出')+'的金币排名':'按 Likes/KiB 排名 · 有效点赞总数 ÷ 区块下载总体积')+'　/　仅统计已合并区块'
 let data=Object.create(null)
 for(const b of blocks){
  if(!b.author||money&&!tips(b))continue
  let key=b[['name','author','model','agent','author','author'][tab]]
  let r=data[key]??={key,items:[],l:0,s:0,t:0}
  r.items.push(b);r.l+=likes(b);r.s+=b.size;r.t+=tips(b)
 }
 if(!Object.keys(data).length){
  $('#rows').innerHTML='<p class="board-empty">'+(money?'暂无打赏记录':authorsAvailable?'暂无已合并区块':'暂未取得工单数据，请稍后刷新')+'</p>'
  return
 }
 const score=r=>money?r.t:r.l/r.s
 $('#rows').innerHTML='<div class="row"><span>#</span><span>'+['区块 / 作者','开发者','模型','Harness','建设者','赞助者'][tab]+'</span><span>'+(tab?'作品数':'模型')+'</span><span>获赞</span><span>KiB</span><span>'+(money?'金币':'Likes/KiB')+'</span><span></span></div>'+
 Object.values(data).sort((a,b)=>score(b)-score(a)).map((r,i)=>{
 let b=r.items[0],idx=b?.i??-1
 const link=tab===2||tab===3?'data-list':'data-user'
 return '<div class="row"><span class="num">'+String(i+1).padStart(2,'0')+'</span><button class="identity" '+link+'="'+idx+'">'+(b&&link==='data-user'?avatar(b.author):'')+'<span>'+r.key+(!tab?'<small>@'+b.author+'</small>':'')+'</span></button><span>'+(tab?r.items.length:b.model)+'</span><span>'+r.l+'</span><span>'+r.s.toFixed(3)+'</span><strong class="score">'+(money?r.t.toLocaleString('en-US'):score(r).toFixed(1))+'</strong>'+(b?'<button '+(tab?link:'data-go')+'="'+idx+'">'+(tab?'作品':'前往')+' ↗</button>':'<span></span>')+'</div>'
 }).join('')
}

function gameVisible(){
 const rect=$('#game').getBoundingClientRect()
 return rect.bottom>innerHeight*.43&&rect.top<innerHeight*.57
}
function pause(){game?.pause(modal.open||!gameVisible())}
function show(title,body){
 panel.innerHTML='<div class="micro">OUR3A　/　CITY CLUB</div><h2>'+title+'</h2>'+body
 if(!modal.open)modal.showModal()
 pause()
}
modal.onclose=pause
partners(show,modal)
function list(i,group){
 const field=group?(tab===2?'model':'agent'):'author',key=blocks[i][field]
 if(!key)return
 show(group?key:avatar(key)+' @'+key,'<p>共建作品　/　点击前往驾驶</p>'+blocks.filter(b=>b.author&&b[field]===key).map(b=>'<button class="entry" data-go="'+b.i+'">'+b.name+'<small>♥ '+likes(b)+'　'+b.size.toFixed(3)+' KiB　↗</small></button>').join('')+(group?'':'<p><a class="lime" href="https://github.com/'+key+'" target="_blank" rel="noopener noreferrer">访问 GitHub 主页 ↗</a></p>'))
}
function go(i){
 if(!game){
  modal.close()
  sessionStorage.setItem('our3a-destination',String(i))
  $('#game').scrollIntoView()
  return
 }
 game.stop();modal.close();$('#game').scrollIntoView({behavior:'instant'});active=i;game?.warp(i);hud();pause()}
$('#invite button').onclick=()=>{
 show('用 QQ 扫码加入玩家群','<div class="invite-large"></div><p>群号 540437853 · 讨论玩法，交流开发进度</p>')
 panel.querySelector('.invite-large').append($('.qq-code').cloneNode(true))
}
$('#copy-group').onclick=async e=>{
 const button=e.currentTarget
 try{
  await navigator.clipboard.writeText('540437853')
  button.textContent='已复制群号'
  setTimeout(()=>button.textContent='540437853 · 复制',1800)
 }catch{show('手动复制群号','<p style="user-select:text">540437853</p>')}
}
function application(){
 show('报名加入中心组',$('#survey').innerHTML)
 modal.scrollTop=0
 const form=$('#application'),role=form.elements.role
 role.onchange=()=>{
  const coding=form.querySelector('#coding')
  coding.hidden=role.value!=='玩法策划'
  for(const field of coding.querySelectorAll('input,textarea'))field.disabled=coding.hidden
 }
 role.onchange()
 form.onsubmit=async e=>{
  e.preventDefault()
  const submit=form.querySelector('button'),feedback=form.querySelector('output')
  const data=Object.fromEntries(new FormData(form))
  data.consent=form.elements.consent.checked
  if(data.programmed)data.programmed=form.elements.programmed.checked
  submit.disabled=true
  feedback.textContent='正在提交…'
  try{
   const response=await fetch('/api/applications',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(12000)})
   const result=await response.json()
   if(!response.ok||!result.ok){feedback.textContent=result.error||'提交失败，请重试';return}
   if(form.isConnected&&modal.open)show('报名已收到','<p>感谢你参与 Our3A！请留意你填写的 QQ 或邮箱。</p>')
  }catch{feedback.textContent='暂时无法连接报名服务，请稍后重试。'}
  finally{submit.disabled=false}
 }
}
async function action(a){
 if(!game&&!['apply','close'].includes(a))return
 if(a==='logout'){
  const button=panel.querySelector('[data-do=logout]')
  button.disabled=true
  fetch('/api/auth/logout',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})
   .then(r=>{if(!r.ok)throw Error();location.reload()})
   .catch(()=>{button.disabled=false;button.textContent='退出失败，请重试'})
 }
 if(a==='apply')application()
 if(a==='audio')notify(game?.toggleSound()?'音效已关闭':'音效已开启')
 if(a==='skin')game?.skins.open(show,modal,notify)
 if(a==='view')game?.cycle()
 if(a==='ride')game?.ride()
 if(a==='race'){
  if($('#race').classList.contains('racing'))game.stop()
  else game?.race()
 }
 if(a==='network')show('区块下载',network(blocks,received))
 if(a==='close')modal.close()
 if(a==='map'){show('晴海市 · 街区地图','<div class="citymap">'+
 blocks.map(b=>'<button class="pin '+(b.i===active?'current':'')+'" data-go="'+b.i+'">'+avatar(b.author)+'<b>'+b.name+'</b><small>'+credit(b)+'</small></button>').join('')+
 '<i class="mapArrow" style="left:'+mapX+'%;top:'+mapZ+'%;transform:translate(-50%,-50%) rotate('+mapAngle+'rad)"></i></div><p>粉色箭头代表你，蓝点代表其他玩家。点选街区前往。</p>')
  game.markPlayers($('.citymap'))
 }
 if(a==='creator')list(active,false)
 if(a==='help')show('操作指南','<p><b>K 试装　 F 上下车　 V 切换镜头　 M 地图</b><br>驾驶 · WASD 行驶，S 制动 / 倒车，空格手刹，降至 10 km/h 以下按 F 下车，C 回看，T 挑战<br>步行 · WASD 移动，Shift 跑，空格跳，Ctrl 或 Z 潜行，← → 转向，按住 C 看正面<br>射击 · 点击画面锁定鼠标，右键瞄准，左键射击，R 换弹，Q 近身出拳。Tab 持枪或收枪，按住右键配合方向键和空格翻滚。Esc 释放鼠标。触屏拖动转向。<br>蓝点代表其他在线玩家。按 M 查看地图，前往同一区块会合。<br>L 点赞　G 打赏　X 重置车辆　N 音效开关</p><button class="lime" data-do="reset">重置车辆</button> <button class="lime" data-do="skin">角色试装 K</button>'+(localTest?'':' <button class="glass" data-do="logout">退出登录</button>'))
 if(a==='reset')go(active)
 if(a==='like'){
  const b=blocks[active]
  if(!b.author)return notify('这个区块还没有建设者')
  if(state.likes.includes(b.i))return notify('已经赞过这个街区')
  try{
   const res=await fetch('/api/auth/like',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({n:b.i+1})})
   if(!res.ok)return notify('点赞需要登录正式账号')
   const {added}=await res.json()
   if(added)b.like++
   if(!state.likes.includes(b.i))state.likes.push(b.i)
   hud();board();notify(added?'♥ 已点赞':'已经赞过这个街区')
  }catch{notify('点赞失败，请稍后重试')}
 }
 if(a==='tip')notify('金币打赏暂未开放')
}
document.addEventListener('click',e=>{
 const el=e.target.closest('button');if(!el)return
 const d=el.dataset
 if(d.do)action(d.do)
 if(d.tab){tab=+d.tab;board()}
 if(d.go)go(+d.go)
 if(d.list)list(+d.list,true)
 if(d.user&&+d.user>=0)list(+d.user,false)

})
hud();board()
fetch('/api/tasks',{cache:'no-store'}).then(r=>r.json()).then(rows=>{if(Array.isArray(rows))updateCredits(rows)}).catch(()=>{})
if(sessionStorage.getItem('our3a-plot')&&location.hash==='#game'){
 history.replaceState(null,'','#construction')
 $('#construction').scrollIntoView()
}
const jobsObserver=new IntersectionObserver(entries=>{
 if(!entries.some(entry=>entry.isIntersecting))return
 jobsObserver.disconnect()
 construction(active,blocks,updateCredits,avatar)
 sessionStorage.removeItem("our3a-plot")
},{rootMargin:'180px'})
jobsObserver.observe($('#construction'))
let localTest=false
async function boot(){
 const access=await session()
 const gate=$('#gate')
 const loginButton=gate.querySelector('.lime')
 loginButton.textContent=access.provider==='zhihu'?'使用知乎登录':'使用 GitHub 登录'
 if(access.authenticated!==true){
  gate.querySelector('p').textContent=access.available?
   (new URLSearchParams(location.search).has('login')?'授权未完成或已过期，请重新登录。':'登录后即可进入游戏，角色外观和战绩会随账号保存。'):
   '登录服务暂未开放，你仍可浏览排行榜和建设工单。'
  gate.querySelector('.lime').hidden=!access.available
  return
 }
 if(access.login&&Number.isSafeInteger(access.githubId)){
  const account=$('#account')
  account.hidden=false
  account.title='@'+access.login+' · 操作指南与退出登录'
  const img=new Image()
  img.alt='@'+access.login
  img.referrerPolicy='no-referrer'
  img.src='https://avatars.githubusercontent.com/u/'+access.githubId+'?s=80'
  account.append(img)
 }
 localTest=access.local===true
 const [{drive},{joinWorld}]=await Promise.all([import('../engine/city.js'),import('./world.js')])
 const world=await joinWorld()
 $('#game').classList.remove('locked')
 game=drive($('#scene'),move,blocks,report,progress,notify,world)
 const pending=sessionStorage.getItem('our3a-destination')
 sessionStorage.removeItem('our3a-destination')
 if(location.hash==='#game'&&/^[0-8]$/.test(pending))go(Number(pending))
 pause()
 if(!localTest){
  const verify=async()=>{if(!document.hidden&&!(await session()).authenticated)location.reload()}
  window.addEventListener('focus',verify)
  window.addEventListener('pageshow',verify)
  setInterval(verify,60000)
 }
}
boot().catch(error=>{
 console.error(error)
 $('#game').classList.add('locked')
 $('#gate p').textContent='游戏启动失败，请启用 WebGL 2 后刷新页面。'
})
window.addEventListener('scroll',pause)
pause()
window.onblur=()=>game?.keys.clear()
const key=e=>document.body.classList.contains('walking')&&e.key==='ArrowLeft'?'turnLeft':document.body.classList.contains('walking')&&e.key==='ArrowRight'?'turnRight':({arrowleft:'a',arrowright:'d',arrowup:'w',arrowdown:'s'}[e.key.toLowerCase()]||e.key.toLowerCase())
window.onkeydown=e=>{
 if(!game||e.target.closest?.('#construction,#intro,#application'))return
 let k=key(e)
 if(modal.open){if(k==='m'&&!e.repeat&&$('.citymap'))modal.close();return}
 if(document.body.classList.contains('walking')&&gameVisible()&&!e.metaKey&&!e.altKey&&['tab','control','z'].includes(k)){
  e.preventDefault()
  if(!e.repeat)game?.keys.add(k==='tab'?'tab':'duck')
  return
 }
 if(!gameVisible()||e.metaKey||(e.ctrlKey&&(!document.body.classList.contains("walking")||!["w","a","s","d","shift"," "].includes(k)))||e.altKey)return
 if(['w','a','s','d',' ','shift','r','q','c','turnLeft','turnRight'].includes(k)){e.preventDefault();if(!e.repeat)game?.keys.add(k)}
 if(!e.repeat)action(({x:'reset',m:'map',g:'tip',l:'like',t:'race',f:'ride',v:'view',k:'skin',n:'audio'})[k])
}
window.onkeyup=e=>{const k=key(e);if(document.body.classList.contains('walking')&&['r',' ','tab','q'].includes(k))return;game?.keys.delete(k)}
for(const b of document.querySelectorAll('[data-key]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);game?.keys.add(b.dataset.key)}
 b.onlostpointercapture=()=>game?.keys.delete(b.dataset.key)
}




