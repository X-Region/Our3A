import * as T from 'three'
const clamp=T.MathUtils.clamp
const angle=x=>Math.atan2(Math.sin(x),Math.cos(x))
export function locomotion(){
 const velocity=new T.Vector3(),rollDir=new T.Vector3()
 let punch=0,hand=1,facing=0,duck=false,roll=0,lock=0,landing=0,airborne=false,weapon=false,settle=0
 function reset(yaw){
  velocity.setScalar(0);punch=0;facing=yaw;duck=airborne=weapon=false;roll=lock=landing=settle=0
 }
 function advance(dt,{keys,yaw,position,allowed,reload}){
  const grounded=position.y<=.001
  const dir=new T.Vector3(-Math.sin(yaw),0,-Math.cos(yaw))
  const right=new T.Vector3(Math.cos(yaw),0,-Math.sin(yaw))
  const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
  const input=dir.clone().multiplyScalar(axis('w','s')).addScaledVector(right,axis('d','a')).normalize()
  const hasInput=input.lengthSq()>.1
  const aiming=keys.has('aim')
  lock=Math.max(0,lock-dt)
  landing=airborne&&grounded?.16:Math.max(0,landing-dt)
  airborne=!grounded
  if(keys.delete('tab')&&!reload&&!roll)weapon=!weapon
  if(keys.delete('duck')&&grounded&&!roll)duck=!duck
  if(keys.has('shift')&&hasInput&&!aiming)duck=false
  if(keys.delete('q')&&grounded&&!reload&&!roll&&!punch){
   hand*=-1;punch=.54;duck=false
  }
  const striking=punch>0
  const impact=punch>.34&&punch-dt<=.34
  const fist=striking?hand*Math.sin(Math.PI*clamp((.54-punch)/.46,0,1)):0
  punch=Math.max(0,punch-dt)
  const press=keys.delete(' ')&&!striking
  const jump=press&&grounded&&!aiming&&!roll&&!landing
  if(jump)duck=false
  if(press&&aiming&&grounded&&!lock&&!reload){
   roll=.76;lock=1.18;duck=false
   rollDir.copy(hasInput?input:dir)
  }
  const rolling=roll>0
  const progress=rolling?clamp(1-roll/.76,0,1):0
  const sprint=keys.has('shift')&&!aiming&&!duck&&!rolling&&!striking&&hasInput
  const fire=keys.has('trigger')||keys.has('shoot')
  if(fire||aiming||reload||striking)settle=.46
  else settle=Math.max(0,settle-dt)
  const speed=velocity.length()
  const max=striking?1.35:duck?1.27:aiming?1.95:sprint?6.4:2.65
  const desired=input.clone().multiplyScalar(max)
  const braking=speed>1.4&&(!hasInput||velocity.dot(input)<0)
  const delta=desired.sub(velocity)
  const accel=!grounded?5:braking?24:sprint?16:19
  if(rolling)velocity.copy(rollDir).multiplyScalar(2.1+4.8*Math.sin(progress*Math.PI))
  else velocity.add(delta.clampLength(0,accel*dt))
  const next=position.clone().addScaledVector(velocity,dt)
  if(!allowed(next.x,position.z)){next.x=position.x;velocity.x=0}
  if(!allowed(next.x,next.z)){next.z=position.z;velocity.z=0}
  position.copy(next)
  const magnitude=velocity.length()
  const moving=magnitude>.08
  const direction=velocity.clone().normalize()
  const desiredYaw=rolling?Math.atan2(-rollDir.x,-rollDir.z):
   settle?yaw:moving?Math.atan2(-direction.x,-direction.z):facing
  const diff=angle(desiredYaw-facing)
  const turn=clamp(diff,-dt*(aiming?21:13),dt*(aiming?21:13))
  facing+=turn
  if(fire&&!rolling&&!striking)facing=yaw
  const relative=direction.clone().applyAxisAngle(new T.Vector3(0,1,0),-facing)
  roll=Math.max(0,roll-dt)
  if(rolling&&!roll)velocity.multiplyScalar(.23)
  return {facing,jump,rolling,impact,striking,aiming:aiming&&!rolling&&!striking,dir,right,
   pose:{fist,moving,sprint,speed:magnitude,forward:-relative.z,side:relative.x,
    turn:clamp(turn/(dt||1)/7,-1,1),brake:braking?Math.min(1,speed/5):0,
    accelerate:hasInput&&!braking?clamp((max-speed)/4,0,1):0,
    crouch:duck,weapon,land:landing>0,roll:progress,rolling}}
 }
 return {advance,reset,get rolling(){return roll>0||punch>0}}
}

