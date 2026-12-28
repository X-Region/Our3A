import * as T from 'three'
import {rig,fits} from '../game/rig.js'
import {template} from '../game/wardrobe.js'
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
renderer.setSize(1500,410)
document.body.style.margin=0
document.body.append(renderer.domElement)
const scene=new T.Scene(),camera=new T.OrthographicCamera(-4.2,4.2,1.13,-1.13,.01,20)
scene.background=new T.Color(0x8599bc)
camera.position.set(0,1,-6);camera.lookAt(0,1,0)
async function build(){
 const actors=[]
 for(const id of Object.keys(fits)){
  const asset=await template(id)
  const r=rig(asset)
  const w=asset.geo.getAttribute('skinWeight')
  for(let i=0;i<w.count;i++)if(Math.abs(w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i)-1)>.0001)throw Error(id+' weights')
  scene.add(r.root);r.root.position.x=3.5-actors.length*1.4
  actors.push(r)
 }
 for(const [name,yaw,m] of [['rest',0,{}],['aim',.58,{aim:true}],['run',1.12,{moving:true,sprint:true,forward:1}],['jump',-.6,{air:true,jump:2}],['reload',.45,{reload:.64}],['seat',1.4,{seat:1,steer:1}],['duck',.65,{crouch:true,aim:true}],['roll',.85,{rolling:true,roll:.46}],['hit',0,{hit:true}],['down',0,{down:true}]]){
  for(const r of actors){
   r.root.rotation.y=yaw
   for(let t=0;t<57;t++)r.pose(1/60,m)
   if(r.mesh.skeleton.bones.length!==26)throw Error('bone count')
  }
  renderer.render(scene,camera)
  const img=new Image()
  img.src=renderer.domElement.toDataURL();img.id=name;document.body.append(img)
 }
 document.title='passed'
}
build().catch(e=>document.title=e.message)


