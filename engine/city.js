import {chassis} from '../game/chassis.js'
import {effects} from '../game/effects.js'
import {foot} from '../game/foot.js'
import {stream} from './stream.js'
import {build} from '../sdk/build.js'
import {challenge} from '../game/challenge.js'
import {coupe} from '../game/coupe.js'
import { summerSky, shops, summerStreet } from '../components/summer.js'
import * as T from 'three'
export function drive(canvas,onMove,index,report,progress,notify,world){
 const renderer=new T.WebGLRenderer({canvas,antialias:true})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(59,1,.15,480)
 scene.fog=new T.FogExp2(0xb2dcff,.0058)
 scene.add(new T.HemisphereLight(0xfff9fe,0xa9b9ff,1.84))
 const light=new T.DirectionalLight(0xffe9c6,2.42)
 light.position.set(62,78,-42);scene.add(light)
 const bounce=new T.DirectionalLight(0xb2dbff,.53)
 bounce.position.set(-48,20,62);scene.add(bounce)
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.shadowMap.autoUpdate=false
 light.castShadow=true
 light.shadow.mapSize.set(2048,2048)
 Object.assign(light.shadow.camera,{left:-68,right:68,top:68,bottom:-68,near:1,far:230})
 light.shadow.camera.updateProjectionMatrix()
 light.shadow.normalBias=.035;light.shadow.bias=-.00012;light.shadow.intensity=.83
 scene.add(light.target)
 const sky=summerSky(paint);scene.add(sky)
 let seed=77
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const cube=new T.BoxGeometry(),stem=new T.CylinderGeometry(.11,.24,1,7),leaf=new T.OctahedronGeometry(), batches=new Map()
 const diffuse=new T.MeshLambertMaterial(),bright=new T.MeshBasicMaterial()
 function shape(x,y,z,w,h,d,color,mat=diffuse,geo=cube,ry=0,rz=0,rx=0){
  if(!batches.has(mat))batches.set(mat,new Map())
  let group=batches.get(mat)
  if(!group.has(geo))group.set(geo,[])
  group.get(geo).push([new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),new T.Vector3(w,h,d)),new T.Color(color)])
 }
 function paint(w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'))
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return new T.MeshBasicMaterial({map})
 }
 const {facades,signs}=shops(paint,rand)
 for(let i=0;i<facades.length;i++){
  const {map}=facades[i]
  facades[i]=new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.15})
 }
 const tree=summerStreet({shape,paint,bright,diffuse,cube,rand,scene})
 const atlas=new T.TextureLoader().load(new URL('../components/crew.webp',import.meta.url).href,()=>{posters.forEach(m=>m.map.needsUpdate=true);render(0)})
 atlas.colorSpace=T.SRGBColorSpace
 const posters=Array.from({length:9},(_,j)=>{
   const map=atlas.clone()
   map.repeat.set(.329,.329);map.offset.set(j%3/3+.002,(2-Math.floor(j/3))/3+.002)
   atlas.addEventListener('dispose',()=>map.dispose())
   return new T.MeshBasicMaterial({map})
 })
 const white=0xfffefb, asphalt=0x777f96
 const road=new T.MeshLambertMaterial({color:asphalt})
 road.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 roadPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n roadPos=(instanceMatrix*vec4(position,1.)).xyz;')
  s.fragmentShader='varying vec3 roadPos;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float center=abs(mod(roadPos.x+48.,96.)-48.);
   float grain=fract(52.982*fract(dot(roadPos.xz,vec2(51.07,4.21))));
   diffuseColor.rgb*=.96+.075*grain;
   diffuseColor.rgb+=vec3(.018,.038,.058)*exp(-center*.2);
  `)
 }
 shape(0,-.16,0,700,.31,700,0xffffff,road)
 // The grid repeats every 96 metres. Roads run through each district centre.
 for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
  let x=i*96,z=j*96
  for(let k=14;k<=82;k+=7){
   for(let side of [-1,1]){
    shape(x+side*.13,.005,z+k,.09,.01,7,0xffbd54)
    shape(x+k,.005,z+side*.13,7,.01,.09,0xffbd54)
    shape(x+side*4.6,.01,z+k,.15,.012,3.6,white)
    shape(x+k,.01,z+side*4.6,3.6,.012,.15,white)
   }
  }
  for(let k=-8;k<=8;k+=1.5)for(let s of [-1,1]){
   shape(x+k,.014,z+s*11,.68,.01,2.6,white)
   shape(x+s*11,.014,z+k,2.6,.01,.68,white)
  }
  for(let s of [-1,1]){
   shape(x+s*9,.01,z+48,.15,.012,70,white)
   shape(x+48,.01,z+s*9,70,.012,.15,white)
  }
  shape(x+48,.07,z+48,76,.2,76,0xd3d4df)
  const style=Math.abs(i+3*j+4)%9
  if(Math.abs(i)<=1&&Math.abs(j)<=1){
   const width=style===4?10:8
   shape(x+17,14.2,z-15,width+.5,width+.5,.45,0x242843)
   shape(x+17,14.2,z-14.7,width,width,.2,0xffffff,posters[style])
   shape(x+17,14.2-width/2,z-14.4,width,.17,.38,0xffe13e,bright)
   shape(x-18,12.5,z-14.8,7.3,7.3,.34,0x193453)
   shape(x-18,12.5,z-14.55,7,7,.2,0xffffff,posters[(style+3)%9])
  }
  for(let k=16;k<=81;k+=16)for(let side of [11,85]){
   tree(x+side,z+k,(j+i+k/16)%3===0);tree(x+k,z+side,(i+j)%2===0)
  }
  for(let s of [-1,1])for(let k of [15,50,81]){
   let a=x+s*10.5,b=z+k
   shape(a,3.6,b,.14,7.2,.14,0x302c49)
   shape(a-s*.64,7.2,b,1.43,.14,.23,0x292742)
   shape(a-1.4*s,7.1,b,1.25,.19,.44,0xfff2bd,bright)
  }
 }
 function flush(){
 for(const [mat,group] of batches)for(const [geo,arr] of group){
  let m=new T.InstancedMesh(geo,mat,arr.length)
  arr.forEach(([matrix,c],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,c)})
  m.castShadow=mat!==road;m.receiveShadow=true;scene.add(m)
 }
 batches.clear()
 }
 flush()
 const load=stream(index,(id,data)=>{
  build(data,id,{shape,facades,signs,bright})
  flush()
  renderer.shadowMap.needsUpdate=true
 },report)
 let last=-1
 const rally=challenge(scene,progress)
 const car=coupe(scene,paint)
 car.traverse(o=>{
  if(o.isMesh&&!o.material.transparent){o.castShadow=true;o.receiveShadow=true}
 })
 // Wind-borne petals near the camera, in world space so steering keeps parallax.
 const petals=new T.InstancedMesh(new T.PlaneGeometry(.105,.055),
   new T.MeshBasicMaterial({color:0xffabc9,side:T.DoubleSide}),240)
 const petal=new T.Object3D()
 petals.frustumCulled=false
 const drift=Array.from({length:petals.count},()=>[rand()*32,rand()*10,rand()*34,rand()*6.28])
 scene.add(petals)
 function wind(p,t){
   drift.forEach(([x,y,z,phase],index)=>{
     const wrap=(v,size)=>v-Math.floor(v/size+.5)*size
     petal.position.set(p.x+wrap(x+t*.67-p.x,32)+Math.sin(phase+t),.14+wrap(y-t*.81,10)+5,p.z+wrap(z-p.z,34))
     petal.rotation.set(phase+t,phase+t*.7,phase+t*.9)
     petal.updateMatrix()
     petals.setMatrixAt(index,petal.matrix)
   })
   petals.instanceMatrix.needsUpdate=true
 }
 let lastFrame=0
 let shadowX=Infinity,shadowZ=Infinity,lastShadow=-Infinity
 const keys=new Set()
 const body=chassis(),sound=effects(canvas)
 const player=foot(scene,car,keys,canvas,notify,sound,world)
 player.skins.prepare()
 let view=0
 let speed=0,yaw=0,id=4,prev=0,active=true
 function warp(n){player.leave();id=n;body.reset();speed=yaw=0;car.position.set((n%3-1)*96+2.4,0,(Math.floor(n/3)-1)*96+35);render(0)}
 function render(dt){
  player.sync(dt)
  const fov=player.active&&keys.has("aim")?40:59+speed*.26
  if(camera.fov!==fov){camera.fov=T.MathUtils.damp(camera.fov,fov,14,dt);if(Math.abs(camera.fov-fov)<.05)camera.fov=fov;camera.updateProjectionMatrix()}
  if(player.active){
   const {p,yaw}=player.step(dt,camera)
   display(p,yaw)
   return
  }
  const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
  const throttle=axis('w','s')
  const p=car.position,impact=body.impact
  body.advance(dt,p,throttle,axis('a','d'),keys.has(' '))
  speed=body.speed;yaw=body.yaw
  car.rotation.y=yaw
  car.userData.suspension(body)
  if(body.impact>4&&impact<=4)sound.crash()
  sound.engine(body,throttle&&!body.brake)
  player.drivePose(dt,body.steer)
  rally.update(p,dt)
  const look=body.follow+(keys.has("c")?Math.PI:0)
  let dist=(camera.aspect<1?10.9:8.3)*[1,1.4,.8][view]+Math.abs(speed)*.035
    for(let r=2;r<dist;r+=.5){
    const cx=p.x+Math.sin(look)*r,cz=p.z+Math.cos(look)*r
    if(Math.abs(cx-Math.round(cx/96)*96)>13&&Math.abs(cz-Math.round(cz/96)*96)>13){dist=r;break}
  }
  camera.position.set(p.x+Math.sin(look)*dist,[2.95,4.2,2.45][view]+Math.min(.18,body.impact*.012),p.z+Math.cos(look)*dist)
  const ahead=look+body.rate*.16
  camera.lookAt(p.x-Math.sin(ahead)*10,1.78,p.z-Math.cos(ahead)*10)
  camera.rotateZ(body.roll*.32)
  display(p,yaw)
 }
 function display(p,yaw){
  id=Math.round(p.z/96)*3+Math.round(p.x/96)+4
  if(id!==last){last=id;load(id)}
  // Keep the sun stationary between grid crossings to prevent shadow shimmer.
  const now=performance.now()
  if(Math.hypot(p.x-shadowX,p.z-shadowZ)>16){
   shadowX=Math.round(p.x/8)*8;shadowZ=Math.round(p.z/8)*8
   light.target.position.set(shadowX,0,shadowZ)
   light.position.set(shadowX+62,78,shadowZ-42)
   renderer.shadowMap.needsUpdate=true
  }
  if((player.active||world.rows.size||Math.abs(speed)>.02)&&now-lastShadow>=50){
   renderer.shadowMap.needsUpdate=true
  }
  if(renderer.shadowMap.needsUpdate)lastShadow=now
  lastFrame=performance.now();wind(p,lastFrame*.001)
  sky.position.copy(camera.position)
  renderer.render(scene,camera)
  onMove(id,Math.round(Math.abs(speed)*3.6),p.x,p.z,yaw)
 }
 function resize(){
  let w=canvas.clientWidth,h=canvas.clientHeight
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();render(0)
 }
 function loop(t){
  let dt=Math.min((t-prev)/1000,.066);prev=t
  if(active&&(world.rows.size||player.active||keys.size||Math.abs(speed)>.01||(!document.hidden&&t-lastFrame>66)))render(dt)
  requestAnimationFrame(loop)
 }
 new ResizeObserver(resize).observe(canvas)
 const [sx,sz]=world.spot||[96*(Math.floor(Math.random()*3)-1)+2.4,96*(Math.floor(Math.random()*3)-1)+25]
 car.position.set(sx,0,sz)
 resize();requestAnimationFrame(loop)
 return {markPlayers:world.markPlayers,toggleSound:sound.toggle,skins:player.skins,keys,warp,cycle(){if(player.active)player.cycle();else view=(view+1)%3;render(0)},ride(){if(speed*3.6>10){notify('请减速至 10 km/h 以下再下车');return}
   body.reset(yaw);car.userData.suspension(body);sound.engine(null);speed=0;rally.stop();player.toggle();render(0)},race(){warp(4);rally.start()},stop:rally.stop,pause(v){active=!v;if(v){sound.engine(null);keys.clear();document.exitPointerLock?.()}}}
}


