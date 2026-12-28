import * as T from 'three'
import {rig,fits} from '../game/rig.js'
import {template} from '../game/wardrobe.js'
const $=q=>document.querySelector(q)
const canvas=$('canvas')
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
const scene=new T.Scene(),camera=new T.OrthographicCamera(-4.55,4.55,1.29,-1.29,.01,20)
camera.position.set(0,1,-7);camera.lookAt(0,1,0)
renderer.setSize(2048,581,false)
let paused=false,auto=true,choice=2,elapsed=0,old=0,lastShot=-1
const walk={moving:true,forward:1}
const actions={
 '待机':()=>({}),
 '起步':t=>({...walk,accelerate:Math.max(0,1-t*2),speed:Math.min(2.65,t*6)}),
 '步行':()=>walk,
 '急停':t=>({...walk,moving:t<.76,sprint:t<.5,brake:t>.5&&t<.8?1:0,speed:Math.max(0,Math.min(6.4,6.4-(t-.5)*23))}),
 '转身':t=>({turn:Math.sin(t*3.93)}),
 '潜行':()=>({...walk,crouch:true,speed:1.27}),
 '翻滚':t=>({rolling:t<.76,roll:Math.min(1,t/.76)}),
 '出拳':t=>({fist:(t<.8?1:-1)*Math.sin(Math.PI*Math.min(1,(t%.8)/.46))}),
 '持枪':()=>({weapon:true}),
 '冲刺':()=>({...walk,sprint:true}),
 '横移':()=>({moving:true,side:1,aim:true}),
 '后退':()=>({moving:true,forward:-1}),
 '跳跃':t=>({air:t<.73,jump:5.8-16*t}),
 '瞄准':t=>({aim:true,pitch:.15*Math.sin(t*3)}),
 '射击':t=>{
  const beat=Math.floor(t*3)
  const fire=beat!==lastShot
  lastShot=beat
  return {aim:true,fire}
 },
 '换弹':t=>({aim:true,reload:Math.max(0,1.2-t)}),
 '受击':t=>({hit:t<.08}),
 '倒地':()=>({down:true}),
 '入座':t=>({seat:T.MathUtils.smoothstep(t,0,.9)}),
 '驾驶':t=>({seat:1,steer:Math.sin(t*4)}),
 '下车':t=>({seat:1-T.MathUtils.smoothstep(t,0,.9)})
}
const names=Object.keys(actions)
const actors=[]
function select(i){
 choice=i;elapsed=0;lastShot=-1
 Array.from($('#actions').children).forEach((el,j)=>el.classList.toggle('on',i===j))
 $('#auto').classList.toggle('on',auto)
}
names.forEach((name,i)=>{
 const button=document.createElement('button')
 button.textContent=name
 button.onclick=()=>{auto=false;select(i);if(paused)draw(.033)}
 $('#actions').append(button)
})
function playback(v){
 paused=v;$('#play').textContent=v?'继续':'暂停'
}
$('#play').onclick=()=>playback(!paused)
$('#frame').onclick=()=>{playback(true);draw(1/30)}
$('#auto').onclick=()=>{auto=!auto;select(choice);playback(false)}
let drag
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,+$('#angle').value]}
canvas.onpointermove=e=>{if(drag){$('#angle').value=drag[1]+(e.clientX-drag[0])*.6;draw(0)}}
canvas.onlostpointercapture=()=>{drag=null}
$('#angle').oninput=()=>draw(0)
function draw(dt){
 elapsed+=dt
 if(auto&&elapsed>=3.2)select((choice+1)%names.length)
 const t=elapsed%1.6,m=actions[names[choice]](t)
 for(const a of actors){
  a.root.position.y=m.air?Math.max(0,t*(5.8-8*t))*.23:0
  a.root.rotation.y=T.MathUtils.degToRad(+$('#angle').value)+(m.turn?1.4*Math.sin(t*3.93):0)
  a.pose(dt,m)
 }
 renderer.render(scene,camera)
}
function tick(now){
 const dt=Math.min(.066,(now-old)*.001)
 old=now
 if(!paused)draw(dt*Number($('#speed').value))
 requestAnimationFrame(tick)
}
async function start(){
 for(const id of Object.keys(fits)){
  const a=rig(await template(id))
  scene.add(a.root);a.root.position.x=3.79-actors.length*1.516
  const label=document.createElement('span')
  label.textContent=({deepseek:'DeepSeek',chatgpt:'GPT',claude:'Claude',qwen:'千问',gemini:'Gemini',grok:'Grok'})[id]||id
  $('section').append(label)
  actors.push(a)
 }
 $('#status').hidden=true;select(choice);requestAnimationFrame(tick)
}
start().catch(e=>{$('#status').textContent='加载失败 · '+e.message})
