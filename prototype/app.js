import {drive} from './city.js'
const $=q=>document.querySelector(q)
const authors=['Riku','Sora','Lumen','Kite','Hana','Orbit','Momo']
const models=['GPT','Claude','Gemini','Qwen'], harness=['Codex','Claude Code','Cursor','OpenCode']
const state=JSON.parse(localStorage.getItem('our3a-v1')||'null')||{cash:1280,likes:[],tips:{}}
const blocks='星港大道 珊瑚湾 海风广场 西岸码头 晴海大道 霓虹海岸 金棕榈街 流光港 南湾中心'.split(' ').map((name,i)=>({
 name,i,author:authors[i%7],model:models[i%4],agent:harness[[0,1,3,2,0,3,2,1,3][i]],
 size:[6,8,11,14,5,9,7,10,12][i],like:[1799,2106,2203,1380,2386,1931,1866,2372,1238][i],tip:2030+i*723
}))
let mapX=50,mapZ=50,mapAngle=0,active=4,tab=0,timer,game
const modal=$('dialog'),panel=$('#panel')
const avatar=n=>{
 const j=authors.indexOf(n)
 return '<span class="avatar" style="background-position:'+j%3*50+'% '+Math.floor(j/3)*50+'%"></span>'
}
const likes=b=>b.like+Number(state.likes.includes(b.i)),tips=b=>b.tip+(state.tips[b.i]||0)
const code=b=>'BAY / 0'+(b.i+1)
function hud(){
 let b=blocks[active]
 $('#cash').textContent=state.cash.toLocaleString('en-US')
 $('#name').textContent=b.name;$('#code').textContent='HARBOR CITY　 /　 0'+(active+1)
 $('#creator').innerHTML=avatar(b.author)+' @'+b.author+' <small> · '+b.model+' / '+b.agent+'　'+b.size+' KiB</small>'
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
 $('#rule').textContent=(money?'按累计'+(tab===4?'收到':'送出')+'的金币排名':'按 Likes/KiB 排名 · 有效点赞总数 ÷ 区块下载总体积')+'　/　示例数据'
 let data={}
 for(const b of blocks){
  let key=b[['name','author','model','agent','author','author'][tab]]
  let r=data[key]??={key,items:[],l:0,s:0,t:0}
  r.items.push(b);r.l+=likes(b);r.s+=b.size;r.t+=tab===5?340*(b.i+1):tips(b)
 }
 if(tab===5)data.me={key:'我',items:[],l:0,s:0,t:1280-state.cash}
 const score=r=>money?r.t:r.l/r.s
 $('#rows').innerHTML='<div class="row"><span>#</span><span>'+['区块 / 作者','开发者','模型','Harness','建设者','赞助者'][tab]+'</span><span>'+(tab?'作品数':'模型')+'</span><span>获赞</span><span>KiB</span><span>'+(money?'金币':'Likes/KiB')+'</span><span></span></div>'+
 Object.values(data).sort((a,b)=>score(b)-score(a)).map((r,i)=>{
 let b=r.items[0],idx=b?.i??-1
 const link=tab===2||tab===3?'data-list':'data-user'
 return '<div class="row"><span class="num">'+String(i+1).padStart(2,'0')+'</span><button class="identity" '+link+'="'+idx+'">'+(b&&link==='data-user'?avatar(b.author):'')+'<span>'+r.key+(!tab?'<small>@'+b.author+'</small>':'')+'</span></button><span>'+(tab?r.items.length:b.model)+'</span><span>'+r.l+'</span><span>'+r.s+'</span><strong class="score">'+(money?r.t.toLocaleString('en-US'):score(r).toFixed(1))+'</strong>'+(b?'<button '+(tab?link:'data-go')+'="'+idx+'">'+(tab?'作品':'前往')+' ↗</button>':'<span></span>')+'</div>'
 }).join('')
}
function save(){localStorage.setItem('our3a-v1',JSON.stringify(state));hud();board()}
function pause(){game?.pause(modal.open||scrollY>$('#game').offsetHeight*.57)}
function show(title,body){
 panel.innerHTML='<div class="micro">OUR3A　/　CITY CLUB</div><h2>'+title+'</h2>'+body
 if(!modal.open)modal.showModal()
 pause()
}
modal.onclose=pause
function list(i,group){
 const field=group?(tab===2?'model':'agent'):'author',key=blocks[i][field]
 show(group?key:avatar(key)+' @'+key,'<p>共建作品　/　点击前往驾驶</p>'+blocks.filter(b=>b[field]===key).map(b=>'<button class="entry" data-go="'+b.i+'">'+b.name+'<small>♥ '+likes(b)+'　'+b.size+' KiB　↗</small></button>').join('')+(group?'':'<p>模拟作者 · 未关联真实 GitHub 账号</p>'))
}
function go(i){modal.close();window.scrollTo({top:0,behavior:'instant'});active=i;game?.warp(i);hud();pause()}
function action(a){
 if(a==='close')modal.close()
 if(a==='map')show('晴海市 · 街区地图','<div class="citymap">'+
 blocks.map(b=>'<button class="pin '+(b.i===active?'current':'')+'" data-go="'+b.i+'">'+avatar(b.author)+'<b>'+b.name+'</b><small>@'+b.author+'</small></button>').join('')+
 '<i class="mapArrow" style="left:'+mapX+'%;top:'+mapZ+'%;transform:translate(-50%,-50%) rotate('+mapAngle+'rad)"></i></div><p>粉色箭头是你的位置，点选街区即可前往。</p>')
 if(a==='creator')list(active,false)
 if(a==='help')show('驾驶指南','<p>W / ↑　油门　　 S / ↓　刹车与倒车<br>A D / ← →　转向　　 空格　急刹<br>R　重置车辆　　 M　城市地图<br>F　点赞　　 G　打赏　　 Esc　关闭窗口</p><p>沿道路探索九个街区，在路口转弯。下滑查看排行榜，点击作者头像访问作品。</p><button class="lime" data-do="reset">重置车辆</button>')
 if(a==='reset')go(active)
 if(a==='join')show('加入建设','<p>复制提示词给你的 AI 编程工具。当前为本地试验场，暂未开放 GitHub 任务领取和投稿。</p><textarea readonly>请为 Our3A 的「'+blocks[active].name+'」设计一个 96 米见方的原创街区。使用 Three.js 程序化建模、共享几何体和随机种子，保留中心道路。尽量减少下载字节，说明如何测量压缩体积，先给我建模方案。</textarea><button class="lime" data-do="copy">复制开发提示词</button>')
 if(a==='copy'){
 const area=$('textarea');area.select()
 navigator.clipboard.writeText(area.value).then(()=>{modal.close();notify('提示词已复制')},()=>{$('[data-do=copy]').textContent='请手动复制已选文字'})
 }
 if(a==='like'){
 if(state.likes.includes(active))return notify('已经赞过这个街区')
 state.likes.push(active);save();notify('♥ 已点赞 · 作者获得 1 枚演示金币')
 }
 if(a==='tip')show(avatar(blocks[active].author)+' 打赏 @'+blocks[active].author,'<p>'+blocks[active].name+'　/　余额 '+state.cash+' 枚演示金币</p><div class="tipset">'+[1,5,10,50,100].map(n=>'<button data-tip="'+n+'">◆ '+n+'</button>').join('')+'</div><p>点击即赠送，仅保存在当前浏览器。</p>')
}
document.addEventListener('click',e=>{
 const el=e.target.closest('button');if(!el)return
 const d=el.dataset
 if(d.do)action(d.do)
 if(d.tab){tab=+d.tab;board()}
 if(d.go)go(+d.go)
 if(d.list)list(+d.list,true)
 if(d.user&&+d.user>=0)list(+d.user,false)
 if(d.tip){
 const n=+d.tip;modal.close()
 if(n>state.cash)return notify('金币不足')
 state.cash-=n;state.tips[active]=(state.tips[active]||0)+n;save();notify('已打赏 '+n+' 枚演示金币')
 }
})
hud();board()
try{game=drive($('#scene'),move)}catch(e){console.error(e);$('#scene').insertAdjacentHTML('afterend','<p style="position:absolute;top:52%;width:100%;text-align:center">三维场景启动失败，请启用 WebGL 2 并刷新页面</p>')}
window.addEventListener('scroll',pause)
window.onblur=()=>game?.keys.clear()
const key=e=>({arrowleft:'a',arrowright:'d',arrowup:'w',arrowdown:'s'}[e.key.toLowerCase()]||e.key.toLowerCase())
window.onkeydown=e=>{
 let k=key(e)
 if(modal.open){if(k==='m'&&!e.repeat&&$('.citymap'))modal.close();return}
 if(scrollY>innerHeight*.5||e.metaKey||e.ctrlKey||e.altKey)return
 if(['w','a','s','d',' '].includes(k)){e.preventDefault();game?.keys.add(k)}
 if(!e.repeat)action(({r:'reset',m:'map',g:'tip',f:'like'})[k])
}
window.onkeyup=e=>game?.keys.delete(key(e))
for(const b of document.querySelectorAll('[data-key]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);game?.keys.add(b.dataset.key)}
 b.onlostpointercapture=()=>game?.keys.delete(b.dataset.key)
}
