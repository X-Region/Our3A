import {handling,sightline} from './handling.js'
import {locomotion} from './locomotion.js'
import * as T from 'three'

import {wardrobe} from './wardrobe.js'
const ink=0x171831
function actor(scene,color){
 const root=new T.Group()
 scene.add(root)
 function box(x,y,z,w,h,d,c,parent=root){
  const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshLambertMaterial({color:c}))
  mesh.position.set(x,y,z);mesh.castShadow=true;parent.add(mesh);return mesh
 }
 const legs=[]
 for(let s of [-1,1]){
  const leg=new T.Group()
  root.add(leg);leg.position.set(.123*s,.86,0);legs.push(leg)
  box(0,-.34,0,.205,.72,.24,ink,leg)
  box(0,-.73,-.04,.23,.21,.35,0xfafaff,leg)
  box(0,-.82,-.04,.24,.065,.36,color,leg)
  box(s*.305,1.33,-.21,.16,.17,.54,color).rotation.x=-.18
  box(s*.22,1.28,-.57,.14,.15,.43,ink).rotation.y=s*.35
  box(s*.245,1.72,0,.085,.22,.18,ink)
  box(s*.25,1.72,.02,.095,.14,.1,color)
 }
 box(0,1.08,0,.5,.57,.32,color)
 box(0,.85,0,.51,.12,.33,ink)
 box(0,1.36,.08,.56,.14,.41,ink)
 box(0,1.21,.17,.38,.22,.06,0xfffbec)
 for(let j=-1;j<=1;j++)box(j*.08,1.21,.21,.045,.164,.02,ink).rotation.z=-.3
 box(0,1.69,0,.402,.43,.38,0xffc598)
 box(0,1.84,.04,.47,.24,.47,ink)
 box(0,1.67,.15,.46,.28,.22,ink)
 for(let j=-2;j<=2;j++){
  box(j*.095,1.91,.04,.11,.19,.41,j===1?color:ink).rotation.z=-.4
  if(Math.abs(j)===1)box(j*.09,1.68,-.193,.04,.063,.017,ink)
 }
 box(.11,1.34,-.88,.14,.21,.72,ink)
 box(.11,1.44,-.98,.15,.07,.41,color)
 box(.11,1.32,-1.29,.09,.09,.2,0x4e5365)
 const flash=box(.11,1.33,-1.47,.2,.2,.24,0xffde31)
 flash.visible=false
 const health=box(0,2.28,0,1.24,.105,.08,color)
 health.material=new T.MeshBasicMaterial({color})
 const ground=box(0,.034,0,.64,.01,.62,0x323550)
 root.visible=false
 return {root,health,flash,walk(phase){legs[0].rotation.x=.56*Math.sin(phase);legs[1].rotation.x=-.56*Math.sin(phase)}}
}
function free(x,z){
 return Math.max(Math.abs(x),Math.abs(z))<143&&
 Math.min(Math.abs(x-Math.round(x/96)*96),Math.abs(z-Math.round(z/96)*96))<9.65
}
function sight(a,b){
 const n=Math.ceil(a.distanceTo(b))
 for(let i=1;i<n;i++)if(!free(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return false
 return true
}
export function foot(scene,car,keys,canvas,notify,sound){
 const gun=handling(),reticle=document.querySelector('#reticle')
 const marker=document.createElement('i')
 reticle.append(marker)
 const hero=actor(scene,0xffcc19),bot=actor(scene,0xff3155),peer=actor(scene,0x12e8ff)
 hero.health.visible=false
 const skins=wardrobe(hero,bot,peer,notify)
 const motion=locomotion()
 let zoom=0,lower=0,traceLife=0,buffer=0
 const p=hero.root.position,other=peer.root.position
 const channel=window.BroadcastChannel?new BroadcastChannel('our3a-duel-v1'):null
 const uid=crypto.randomUUID()
 let ammo=16,reloading=0,jump=0,pitch=0,range=0
 let active=false,yaw=0,hp=100,cool=0,enemyDelay=2,botHP=100,returnAt=0,phase=0,lastSend=0,lastSeen=0,peerId='',score=0
 let state={},peerState={},hit=false,botHit=false,dead=0
 let transition=null,driven=false
 const meter=document.querySelector('#vitals'),ride=document.querySelector('#ride')
 function update(){
  document.querySelector('#ammo').textContent=reloading>0?'换弹中…':'◆  '+String(ammo).padStart(2,'0')+' / 16'
  const near=p.distanceTo(car.position)<4.3
  ride.textContent=active?(near?'F 上车':'找车 '+Math.round(p.distanceTo(car.position))+' m'):'F 下车'
  meter.textContent='HP '+hp+'　/　击倒 '+score+'　'+(peer.root.visible?'双人训练':'单人训练')
 }
 function send(extra={}){
  channel?.postMessage({uid,active,state,y:p.y,skin:skins.current,x:p.x,z:p.z,yaw:hero.root.rotation.y,hp,...extra})
 }
 setInterval(()=>{if(active&&Date.now()-lastSend>500)send()},900)
 function hurt(damage){
  if(dead)return
  hit=true;hp-=damage
  document.querySelector('#damage').animate([{opacity:.85},{opacity:0}],450)
  if(hp<=0){notify('已被击倒，回到车旁');dead=1.55;hp=0;send({down:true})}
  update()
 }
 if(channel)channel.onmessage=({data:m})=>{
  if(!active||!m||m.uid===uid)return
  if(!m.active){if(m.uid===peerId)lastSeen=0;return}
  if(peerId&&peerId!==m.uid&&peer.root.visible)return
  skins.remote(m.skin);peerId=m.uid;lastSeen=Date.now()
  other.set(m.x,m.y||0,m.z);peerState=m.state||{}
  peer.root.rotation.y=m.yaw
  peer.health.scale.x=Math.max(0,m.hp/100)
  if(m.down){score++;notify('击倒对手')}
  if(m.hit===uid&&!transition&&p.distanceTo(other)<(m.fist?1.66:60)&&sight(p,other))hurt(20)
 }
 function spawn(){
  dead=0;hp=100;ammo=16;reloading=0;pitch=jump=0;cool=0;enemyDelay=2;botHP=100;returnAt=0
  yaw=car.rotation.y
  for(const angle of [0,Math.PI,Math.PI/2,-Math.PI/2]){
   p.copy(car.position);p.x+=2.9*Math.cos(yaw+angle);p.z-=2.9*Math.sin(yaw+angle)
   if(free(p.x,p.z))break
  }
  const pos=bot.root.position
  for(const a of [yaw,0,Math.PI/2,Math.PI,Math.PI*1.5]){
   pos.set(p.x-15*Math.sin(a),0,p.z-15*Math.cos(a))
   if(free(pos.x,pos.z)&&sight(p,pos)){yaw=a;break}
  }
  traceLife=buffer=0;gun.reset();motion.reset(yaw);zoom=lower=0;state={}
  bot.health.scale.x=1
 }
 function leave(){
  transition=null;car.userData.door(0);hero.root.scale.setScalar(1)
  active=hero.root.visible=bot.root.visible=peer.root.visible=false
  dead=0;document.body.dataset.motion='driving'
  document.body.classList.remove('walking')
  keys.clear();line.visible=false;drag=null;document.exitPointerLock?.();send();update()
 }
 function drivePose(dt,steer){
  car.userData.steer(steer)
  if(!driven&&!skins.ready)return
  document.body.dataset.motion="driving"
  hero.root.visible=true
  p.set(.39,.006,.19).applyQuaternion(car.quaternion).add(car.position)
  hero.root.rotation.y=car.rotation.y
  hero.root.scale.setScalar(.83)
  skins.step(dt,{seat:1,steer})
 }
 function travel(dt,camera){
  const tr=transition
  document.body.dataset.motion=tr.enter?'enter':'exit'
  if(!skins.ready&&!tr.enter&&performance.now()-tr.created<2500)return {p,yaw}
  ride.textContent=tr.enter?'上车中…':'下车中…' 
  tr.t=Math.min(1,tr.t+dt/1.12)
  document.body.dataset.seatProgress=String(Math.round(tr.t*100))
  const ease=v=>T.MathUtils.smoothstep(v,0,1)
  const t=tr.enter?tr.t:1-tr.t,seat=ease((t-.28)/.54)
  const start=tr.out,end=new T.Vector3(.39,.006,.19).applyQuaternion(car.quaternion).add(car.position)
  const edge=new T.Vector3(1.44,0,.25).applyQuaternion(car.quaternion).add(car.position)
  p.lerpVectors(start,edge,ease(t/.38)).lerp(end,seat)
  hero.root.rotation.y=car.rotation.y+Math.sin(Math.PI*t)*1.17
  hero.root.scale.setScalar(1-seat*.17)
  car.userData.door(ease(t/.27)*(1-ease((t-.71)/.29)))
  state={seat,door:Math.sin(Math.PI*t),moving:t<.4,forward:tr.enter?1:-1}
  skins.step(dt,state)
  camera.position.set(5.1,1.86,1.94).applyQuaternion(car.quaternion).add(car.position)
  camera.lookAt(car.position.x,1,car.position.z)
  if(tr.t===1){
   delete document.body.dataset.seatProgress
   transition=null
   if(tr.enter){driven=true;leave();drivePose(0,0)}
   else {p.copy(start);hero.root.rotation.y=yaw;send()}
  }
  return {p,yaw}
 }
 function toggle(){
  if(transition||dead||motion.rolling||p.y>.15&&active)return
  if(active){
   if(p.distanceTo(car.position)>4.3){notify('靠近车辆后按 F 上车');return}
   document.exitPointerLock?.();transition={enter:true,out:p.clone(),t:0};keys.clear();return
  }
  skins.start();active=hero.root.visible=true
  spawn();transition={created:performance.now(),enter:false,out:p.clone(),t:0};keys.clear();document.body.classList.add('walking');update();send()
 }
 let drag=null
 canvas.oncontextmenu=e=>e.preventDefault()
 const turn=(x,y)=>{
  yaw-=x*(keys.has('aim')?.002:.004)
  pitch=T.MathUtils.clamp(pitch-y*.003,-.52,.44)
 }
 document.addEventListener('mousemove',e=>{
  if(active&&document.pointerLockElement===canvas)turn(e.movementX,e.movementY)
 })
 document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement){keys.delete('aim');keys.delete('shoot')}})
 canvas.addEventListener('mousedown',e=>{
  if(!active)return
  {
   if(e.button===2)keys.add('aim')
   if(e.button===0){keys.add('shoot');keys.add('trigger')}
   if(!document.pointerLockElement)canvas.requestPointerLock?.()?.catch(()=>{})
  }
 })
 canvas.addEventListener('pointerdown',e=>{
  if(!active)return
  drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)
 })
 canvas.onpointermove=e=>{
  if(drag===null||!active||document.pointerLockElement)return
  turn(e.clientX-drag[0],e.clientY-drag[1]);drag=[e.clientX,e.clientY]
 }
 window.addEventListener('mouseup',e=>keys.delete(e.button===2?'aim':'shoot'))
 canvas.onlostpointercapture=()=>{drag=null}
 const line=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3()]),new T.LineBasicMaterial({color:0xffd531}))
 line.frustumCulled=false;line.visible=false;scene.add(line)
 function trace(a,b){
  const pos=line.geometry.attributes.position
  pos.setXYZ(0,a.x,a.y+1.33,a.z)
  pos.setXYZ(1,b.x,b.y,b.z)
  pos.needsUpdate=true
  traceLife=.065;line.material.transparent=true;line.material.opacity=1
  line.visible=true
 }
 function step(dt,camera){
  if(transition){
   keys.delete(' ');keys.delete('duck');keys.delete('trigger');keys.delete('q')
   return travel(dt,camera)
  }
  if(dead){
   line.visible=false;hero.flash.visible=bot.flash.visible=false
   dead=Math.max(0,dead-dt)
   document.body.dataset.motion='down'
   state={down:true};keys.clear()
   skins.step(dt,state)
   if(!dead)spawn()
   return {p,yaw}
  }
  const time=Date.now()
  traceLife=Math.max(0,traceLife-dt)
  line.visible=traceLife>0;line.material.opacity=traceLife/.065
  bot.flash.visible=false
  peer.root.visible=time-lastSeen<3500
  if(peer.root.visible&&p.distanceToSquared(other)<.05&&uid>peerId){
   const angle=yaw+Math.PI
   const x=p.x-10*Math.sin(yaw),z=p.z-10*Math.cos(yaw)
   if(free(x,z)){p.set(x,0,z);yaw=angle}
  }
  bot.root.visible=!peer.root.visible
  const fallen=time<returnAt
  bot.health.visible=!fallen
  const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
  yaw+=axis('turnLeft','turnRight')*dt*2.2
  const {dir,right:side,pose,facing,rolling,impact,striking,aiming,jump:takeoff}=motion.advance(dt,{
   keys,yaw,position:p,reload:reloading>0,
   allowed:(x,z)=>free(x,z)&&Math.hypot(x-car.position.x,z-car.position.z)>2.25
  })
  const {moving}=pose
  if(takeoff)jump=5.8
  jump-=dt*16;p.y=Math.max(0,p.y+jump*dt);if(!p.y)jump=0
  hero.root.rotation.y=facing
  phase=moving?phase+dt*(pose.sprint?16:10):0;hero.walk(phase)
  if((keys.delete('r')||ammo===0)&&!rolling&&!striking&&reloading<=0&&ammo<16)reloading=1.2
  if(reloading>0){
   const before=reloading
   reloading-=dt
   if(before>.93&&reloading<=.93||before>.32&&reloading<=.32)sound.reload()
   if(reloading<=0)ammo=16
  }
  const target=peer.root.visible?peer:bot,q=target.root.position
  const delta=q.clone().sub(p),dist=delta.length()
  zoom=T.MathUtils.damp(zoom,aiming?1:0,15,dt)
  lower=T.MathUtils.damp(lower,rolling?.46:pose.crouch?.31:0,12,dt)
  const length=T.MathUtils.lerp([3.6,4.8,2.35][range],1.55,zoom) + (rolling?Math.sin(pose.roll*Math.PI)*.75:0)
  const recoil=gun.advance(dt)
  camera.position.copy(p).addScaledVector(dir,-length).addScaledVector(side,.74-.24*zoom).setY(p.y+1.92-lower-(pitch+recoil)*length)
  camera.lookAt(p.clone().addScaledVector(dir,13).setY(p.y+1.22-lower+13*Math.tan(pitch+recoil)))
  const ray=camera.getWorldDirection(new T.Vector3())
  const eligible=!rolling&&!striking&&!keys.has('c')&&(peer.root.visible||!fallen)&&dist<58&&target.root.visible&&sight(p,q)
  const aim=eligible&&sightline(camera.position,ray,q)
  const spread=gun.spread(aiming,pose,p.y>0)
  reticle.classList.toggle('lock',!!aim)
  const gap=3+spread*canvas.clientHeight/(2*Math.tan(camera.fov*Math.PI/360))
  reticle.style.setProperty('--gap',Math.min(42,gap)+'px')
  cool-=dt;hero.flash.visible=false
  const contact=impact&&dist<1.58&&dir.dot(delta)>.55*dist&&target.root.visible&&sight(p,q)&&(peer.root.visible||!fallen)
  const tapped=keys.delete('trigger')
  buffer=tapped&&!rolling&&!striking&&reloading<=0?.105:Math.max(0,buffer-dt)
  const shot=(buffer>0||keys.has('shoot'))&&!keys.has('c')&&!rolling&&!striking&&cool<=0&&reloading<=0&&ammo>0
  let landed=false
  if(shot){
   buffer=0;ammo--
   cool=.22+(tapped||cool< -dt?0:cool)
   hero.flash.visible=true
   const angle=Math.random()*Math.PI*2,radius=Math.sqrt(Math.random())*spread
   ray.addScaledVector(side,Math.cos(angle)*radius)
   ray.y+=Math.sin(angle)*radius;ray.normalize()
   const point=eligible&&sightline(camera.position,ray,q)
   landed=!!point
   const end=point||camera.position.clone().addScaledVector(ray,58)
   trace(p,end)
   sound.shot(landed)
   camera.rotateX(gun.fire(aiming,pose.crouch))
   if(landed)marker.animate([{opacity:1,transform:'scale(1.35)'},{opacity:0,transform:'scale(.78)'}],230)
  }
  if(landed||contact){
   if(peer.root.visible)send({hit:peerId,fist:contact})
   else{
    botHit=true;botHP-=20;bot.health.scale.x=botHP/100
    if(botHP<=0){
     score++;notify('训练对手已击倒');returnAt=time+2800
     botHP=100;bot.health.scale.x=1;enemyDelay=3
    }
   }
  }
  if(bot.root.visible&&!fallen){
   bot.root.rotation.y=Math.atan2(q.x-p.x,q.z-p.z)
   enemyDelay-=dt
   if(enemyDelay<=0&&dist<35&&sight(q,p)){if(!shot)trace(q,p.clone().setY(p.y+1.25));bot.flash.visible=true;hurt(10);enemyDelay=1.5}
  }
  state={...pose,
   air:p.y>0,jump,aim:aiming,pitch:pitch+recoil,fire:hero.flash.visible,reload:Math.max(0,reloading),hit}
  if(rolling)document.body.dataset.rollPhase=String(Math.round(pose.roll*100))
  else if(document.body.dataset.rollPhase)delete document.body.dataset.rollPhase
  document.body.dataset.motion=striking?'punch':rolling?'roll':state.fire?'shoot':state.reload?'reload':state.air?'jump':state.aim?'aim':state.crouch?'crouch':moving?(state.sprint?'sprint':'walk'):'idle'
  const botState={aim:true,fire:bot.flash.visible,hit:botHit,down:time<returnAt}
  skins.step(dt,state,botState,peerState)
  hit=botHit=false
  if(peerState)peerState.fire=peerState.hit=false
  const shooter=state.fire?hero:botState.fire?bot:null
  if(shooter?.muzzle&&line.visible){
   line.geometry.attributes.position.setXYZ(0,...shooter.muzzle.toArray())
   line.geometry.attributes.position.needsUpdate=true
  }
  if(time-lastSend>100||state.fire||state.hit){send();lastSend=time}
  reticle.style.opacity=keys.has('c')||rolling||striking?'0':'1'
  if(keys.has('c')){
   camera.position.copy(p).addScaledVector(dir,3.25).setY(p.y+1.12)
   camera.lookAt(p.x,p.y+1.02,p.z)
  }
  update()
  return {p,yaw}
 }
 return {drivePose,skins,toggle,leave,step,cycle(){range=(range+1)%3},get active(){return active}}
}




