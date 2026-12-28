import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {chassis} from '../game/chassis.js'
import {handling,sightline} from '../game/handling.js'

function drive(fps,hand){
 const car=chassis(),p={x:0,z:35}
 const run=(seconds,gas,turn,brake)=>{
  for(let i=0;i<fps*seconds;i++)car.advance(1/fps,p,gas,turn,brake)
 }
 run(2,1,0,false)
 const speed=car.speed
 run(.5,0,1,hand)
 const slip=car.slip
 run(1,0,0,false)
 assert.ok(Math.abs(car.slip)<.01)
 return {speed,slip,...p,yaw:car.yaw}
}
test('repeatable throttle, slide and grip recovery at 30, 60 and 144 Hz',()=>{
 const a=drive(30,true)
 assert.deepEqual(a,drive(60,true))
 assert.deepEqual(a,drive(144,true))
 assert.ok(a.slip>2*drive(60,false).slip)
})
test('brake through zero before reverse, stop at city edge',()=>{
 const s=chassis(),p={x:0,z:35}
 const run=(seconds,gas)=>{for(let i=0;i<seconds*60;i++)s.advance(1/60,p,gas,0,false)}
 run(1,1);run(.65,-1)
 assert.ok(s.speed<.01)
 const stop=p.z
 run(1,-1);assert.ok(p.z>stop)
 run(14,1);assert.ok(p.z>=-143&&p.z< -142)
})
test('aim, stance and movement affect spread, recovery is frame independent',()=>{
 const recoil=fps=>{
  const g=handling()
  const pose={speed:0,crouch:false}
  const rest=g.spread(true,pose,false)
  assert.ok(g.spread(false,pose,false)>rest)
  assert.ok(g.spread(true,{...pose,speed:2},false)>rest)
  assert.ok(g.spread(true,{...pose,crouch:true},false)<rest)
  g.fire(true,false)
  assert.ok(g.spread(true,pose,false)>rest)
  for(let i=0;i<fps/2;i++)g.advance(1/fps)
  return g.advance(0)
 }
 assert.ok(recoil(30)<.001)
 assert.ok(Math.abs(recoil(30)-recoil(144))<1e-10)
})
test('reticle ray rejects near misses and targets behind camera',()=>{
 const start=new Vector3(.5,1.8,2),feet=new Vector3(0,0,-15)
 const ray=new Vector3(0,1.2,-15).sub(start).normalize()
 assert.ok(sightline(start,ray,feet))
 assert.equal(sightline(start,ray,feet.clone().setX(.6)),null)
 assert.equal(sightline(start,ray,feet.clone().setY(2)),null)
 assert.equal(sightline(start,ray.negate(),feet),null)
})
