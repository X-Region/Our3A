import * as T from 'three'
import {slot,skinIds} from './wardrobe.js'

export function joinWorld(){
 return new Promise(resolve=>{
  const rows=new Map(),badge=document.querySelector('#population')
  let ws,id,retry=500,previous='',sent=0
  let map
  function markPlayers(el){
   map=el
   for(const dot of el.querySelectorAll('.online-dot'))dot.remove()
   for(const r of rows.values()){
    const dot=document.createElement('i')
    dot.className='online-dot'
    dot.style.left=(50+r[4]/2.88)+'%'
    dot.style.top=(50+r[5]/2.88)+'%'
    el.append(dot)
   }
  }
  const world={markPlayers,rows,damage:null,kill:null,attack:(target,fist)=>send([target,+fist]),publish}
  function send(packet){
   if(!id||ws.readyState!==1||ws.bufferedAmount>8192)return
   ws.send(JSON.stringify(packet))
  }
  function publish(car,walker,skin,state){
   if(!id)return
   const now=performance.now()
   if(now-sent<90&&!state.fire)return
   const c=car.position,p=walker?.position||c
   const bits=['moving','sprint','crouch','aim','fire','rolling','reload','weapon','air','fist']
   const flags=walker?bits.reduce((n,key,i)=>state[key]?n|(1<<i):n,0):0
   const packet=[c.x,c.z,car.rotation.y,p.x,p.z,p.y,walker?.rotation.y||0,+!!walker,flags,
    skinIds.indexOf(skin),state.forward||0,state.side||0,state.pitch||0].map(v=>Math.round(v*100)/100)
   const text=packet.join()
   if(text!==previous&&ws.readyState===1&&ws.bufferedAmount<8192){
    send(packet);previous=text;sent=now
   }
  }
  function connect(){
   ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/api/world')
   ws.onmessage=e=>{
    const msg=JSON.parse(e.data)
    if(msg.id){
     id=world.id=msg.id;retry=500;previous='';world.spot=msg.spot
     if(Number.isInteger(msg.skin)&&skinIds[msg.skin]){
      world.savedSkin=skinIds[msg.skin]
      world.restoreSkin?.(world.savedSkin)
     }
     resolve(world)
    }
    const solo=!rows.size
    if(msg.leave)rows.delete(msg.leave)
    if(msg.rows)for(const row of msg.rows){
     if(row[0]!==id)rows.set(row[0],row)
     else world.hp=row[14]
    }
    if(solo&&rows.size)world.onJoin?.()
    if(map?.isConnected)markPlayers(map)
    if(msg.damage){world.hp=msg.hp;world.damage?.(msg.hp)}
    if(msg.kill)world.kill?.()
    if(badge.dataset.count!==String(rows.size+1)){
     badge.dataset.count=rows.size+1;badge.textContent='本房间 '+(rows.size+1)
    }
   }
   ws.onclose=()=>{
    id=null;rows.clear();if(map?.isConnected)markPlayers(map);delete badge.dataset.count;badge.textContent='重连中'
    setTimeout(connect,retry);retry=Math.min(10000,retry*2)
   }
  }
  connect()
  setTimeout(()=>resolve(world),2500)
 })
}

export function crowd(scene,car,world,actor){
 const members=new Map(),goal=new T.Vector3(),prototype=car.clone()
 function create(id){
  const vehicle=prototype.clone()
  scene.add(vehicle)
  const model=actor(scene,0x12e8ff)
  model.id=id
  const skin=slot(model)
  const dot=document.createElement('i')
  dot.className='online-dot';dot.dataset.player=id
  document.querySelector('#streets').append(dot)
  return {model,vehicle,skin,dot}
 }
 function place(root,x,y,z,yaw,dt){
  goal.set(x,y,z)
  const k=!root.visible||goal.distanceToSquared(root.position)>100?1:1-Math.exp(-16*dt)
  root.position.lerp(goal,k)
  const d=yaw-root.rotation.y
  root.rotation.y+=Math.atan2(Math.sin(d),Math.cos(d))*k
 }
 return (dt,origin)=>{
  const targets=[]
  for(const [id,m] of members)if(!world.rows.has(id)){
   m.vehicle.removeFromParent();m.dot.remove();m.skin.dispose();m.model.root.removeFromParent()
   members.delete(id)
  }
  for(const [id,row] of world.rows){
   const [_,cx,cz,cy,x,z,y,yaw,walk,f,index,forward,side,pitch,hp]=row
   const m=members.get(id)||create(id)
   if(!members.has(id)){members.set(id,m);m.vehicle.visible=false}
   const {model,vehicle,skin,dot}=m
   if(m.row!==row){
    dot.style.left=(50+x/2.88)+'%';dot.style.top=(50+z/2.88)+'%'
    dot.dataset.mode=walk?'foot':'car'
    m.fire=!!(f&16);m.row=row
   }
   place(vehicle,cx,0,cz,cy,dt)
   vehicle.visible=vehicle.position.distanceTo(origin)<135
   place(model.root,x,y,z,yaw,dt)
   model.root.visible=!!walk&&model.root.position.distanceTo(origin)<85
   if(!model.root.visible)continue
   if(skin.wanted!==skinIds[index]&&(!m.retry||Date.now()>m.retry)){
    skin.set(skinIds[index]).catch(()=>{m.retry=Date.now()+15000})
   }
   model.health.scale.x=hp/100
   skin.update(dt,{forward,side,pitch,moving:!!(f&1),sprint:!!(f&2),crouch:!!(f&4),aim:!!(f&8),
    fire:m.fire,rolling:!!(f&32),roll:f&32?.5:0,reload:f&64?.6:0,weapon:!!(f&128),air:!!(f&256),fist:f&512?.7:0,down:!hp})
   m.fire=false
   if(hp)targets.push(model)
  }
  return targets
 }
}
