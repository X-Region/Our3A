import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Scene,Group,PerspectiveCamera} from 'three'
import {foot} from '../game/foot.js'

test('unarmed strikes need range and facing, five contacts knock down the opponent',async t=>{
 const noop=()=>{}
 const elements=new Map()
 const dom={
  createElement:()=>({animate:noop}),
  body:{classList:{add:noop,remove:noop},dataset:{}},addEventListener:noop,
  querySelector(id){
   if(!elements.has(id))elements.set(id,{animate:noop,append:noop,style:{setProperty:noop},classList:{toggle:noop}})
   return elements.get(id)
  }
 }
 const env={window:{addEventListener:noop},document:dom,localStorage:{getItem:()=>null},fetch:async()=>({ok:false}),setInterval:noop}
 for(const [name,value] of Object.entries(env)){
  const original=Object.getOwnPropertyDescriptor(globalThis,name)
  Object.defineProperty(globalThis,name,{value,configurable:true})
  t.after(()=>original?Object.defineProperty(globalThis,name,original):delete globalThis[name])
 }
 const keys=new Set(),scene=new Scene(),car=new Group(),camera=new PerspectiveCamera()
 car.userData.door=noop
 const player=foot(scene,car,keys,{addEventListener:noop,clientHeight:600},noop,{shot:noop,reload:noop})
 player.toggle()
 const tick=n=>{for(let i=0;i<n;i++)player.step(1/60,camera)}
 const punch=()=>{keys.add('q');tick(35)}
 t.mock.method(performance,'now',()=>100000)
 tick(90)
 assert.equal(dom.body.dataset.motion,'idle')
 const avatar=scene.children[0],enemy=scene.children[1]
 const health=enemy.children.find(o=>o.material?.color.getHex()===0xff3155&&o.position.y>2)
 punch()
 assert.equal(health.scale.x,1)
 avatar.position.z=enemy.position.z-1
 punch()
 assert.equal(health.scale.x,1)
 avatar.position.z=enemy.position.z+1.2
 punch()
 assert.equal(health.scale.x,.8)
 for(let i=0;i<4;i++)punch()
 assert.match(elements.get('#vitals').textContent,/击倒 1/)
 assert.match(elements.get('#ammo').textContent,/16 \/ 16/)
 await new Promise(resolve=>setImmediate(resolve))
})
