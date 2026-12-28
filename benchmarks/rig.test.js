import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {rig,joints,fits} from '../game/rig.js'

for(const id of Object.keys(fits)){
 test(id+' shares humanoid layout, handles blending and has independent state',()=>{
  const geo=new T.BufferGeometry()
  const rest=joints(id)
  const resource={geo,id,rest,material:new T.MeshBasicMaterial()}
  const a=rig(resource),b=rig(resource)
  assert.deepEqual(Object.keys(a.bones),joints('deepseek').map(j=>j.name))
  assert.equal(a.mesh.geometry,b.mesh.geometry)
  assert.notEqual(a.mesh.skeleton,b.mesh.skeleton)
  assert.equal(a.gun.parent,a.bones.hand1)
  const play=(state,n=48)=>{
   for(let i=0;i<n;i++)a.pose(1/60,state)
   a.root.updateMatrixWorld(true)
   a.mesh.skeleton.update()
   assert.ok(a.mesh.skeleton.boneMatrices.every(Number.isFinite))
   return a.bones.hand1.getWorldPosition(new T.Vector3())
  }
  const restHand=play({})
  assert.equal(a.gun.visible,false)
  const aimHand=play({aim:true})
  assert.ok(aimHand.z<restHand.z-.19)
  assert.equal(a.gun.visible,true)
  assert.equal(b.bones.arm1.rotation.x,0)
  play({fire:true},1)
  assert.ok(a.muzzle.visible)
  const reloadHand=play({reload:.6})
  assert.ok(reloadHand.y<aimHand.y)
  assert.equal(a.muzzle.visible,false)
  const stride=Array.from({length:60},()=>{play({moving:true,forward:1,sprint:true},1);return a.bones.thigh1.rotation.x})
  assert.ok(Math.max(...stride)-Math.min(...stride)>.9)
  play({moving:true,side:1})
  play({air:true,jump:3})
  assert.ok(a.bones.knee1.rotation.x<-.65)
  play({hit:true},1)
  assert.ok(a.bones.spine.rotation.z<0)
  play({seat:1,steer:1})
  assert.equal(a.gun.visible,false)
  assert.equal(a.bones.hips.position.y,.53)
  play({down:true},100)
  assert.ok(a.bones.hips.position.y<.2)
  assert.ok(play({},180).distanceTo(restHand)<.05)
  a.dispose();b.dispose();geo.dispose();resource.material.dispose()
 })
}

