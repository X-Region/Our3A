import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {locomotion} from '../game/locomotion.js'

function actor(hz=60){
 const control=locomotion()
 const position=new Vector3()
 const keys=new Set()
 function tick(options={}){
  return control.advance(1/hz,{position,keys,yaw:0,allowed:()=>true,...options})
 }
 return {position,keys,tick,control}
}
test('free movement turns the body, aim strafes, stopping takes distance',()=>{
 const {position,keys,tick}=actor()
 keys.add('d')
 const first=tick()
 assert.ok(first.pose.speed>0&&first.pose.speed<1)
 let result
 for(let i=0;i<30;i++)result=tick()
 assert.ok(result.pose.forward>.99)
 assert.ok(Math.abs(result.facing+Math.PI/2)<1e-4)
 keys.add('aim')
 for(let i=0;i<30;i++)result=tick()
 assert.ok(result.pose.side>.99)
 const x=position.x
 keys.clear()
 assert.ok(tick().pose.brake>0)
 for(let i=0;i<30;i++)result=tick()
 assert.ok(!result.pose.moving&&position.x>x)
})
test('roll respects walls, cannot start during reload or retrigger on cooldown',()=>{
 const {position,keys,tick}=actor()
 keys.add('aim');keys.add(' ')
 assert.ok(!tick({reload:true}).rolling)
 keys.add(' ')
 let result
 for(let i=0;i<48;i++){
  result=tick({allowed:(x,z)=>z>=-1})
  if(i===0)assert.ok(result.rolling&&!result.aiming)
 }
 assert.ok(!result.rolling&&position.z>=-1)
 keys.add(' ')
 assert.ok(!tick().rolling)
})
test('punch has one impact per strike and cannot chain into an aerial roll',()=>{
 for(const hz of [16,30,60,144]){
  const {keys,tick}=actor(hz)
  keys.add('q');keys.add('aim');keys.add(' ')
  let hits=0
  for(let i=0;i<hz;i++){
   const result=tick()
   assert.ok(!result.rolling&&!result.jump)
   if(result.impact)hits++
  }
  assert.equal(hits,1)
  keys.add('q')
  assert.ok(!tick({reload:true}).striking)
 }
})
test('crouch, sprint, holster and reset are deterministic',()=>{
 const {control,keys,tick}=actor()
 keys.add('duck');keys.add('tab')
 let result=tick()
 assert.ok(result.pose.crouch&&result.pose.weapon)
 keys.add('shift');keys.add('w')
 result=tick()
 assert.ok(result.pose.sprint&&!result.pose.crouch)
 keys.clear();control.reset(0)
 assert.ok(!tick().pose.weapon)
})
