import * as T from 'three'
const V=(...v)=>new T.Vector3(...v)
const clamp=x=>Math.min(1,Math.max(0,x))
function smooth(x,a,b){const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}

// Height 1.96 m including accessories. Local forward -Z, right +X.
// shoulder Y, spread, elbow X/Y, wrist X/Y/Z, hip Y, foot Z, skirt coverage, body Z, X bias
export const fits={
 deepseek:[1.43,.164,.242,1.19,.334,1.025,-.108,.94,-.10,.83,-.09,.037],
 chatgpt:[1.44,.154,.216,1.21,.289,1.036,-.072,.96,.01,.65,.015,0],
 claude:[1.46,.16,.205,1.215,.256,1.01,-.062,.96,-.03,.84,-.017,0],
 qwen:[1.43,.167,.233,1.19,.309,1,-.115,.94,-.025,.8,-.025,0],
 gemini:[1.46,.16,.221,1.21,.315,1.032,-.109,.99,-.09,.06,-.086,0],
 grok:[1.37,.161,.236,1.12,.357,.953,-.067,.87,-.085,.19,-.061,0]
}
export function joints(id){
 const [sh,sx,ex,ey,wx,wy,wz,hip,fz,_,z]=fits[id]
 const list=[]
 const add=(name,parent,...xyz)=>list.push({name,parent,pos:V(...xyz)})
 add('hips',null,0,hip,z)
 add('spine','hips',0,hip+.105,z)
 add('chest','spine',0,sh-.165,z)
 add('neck','chest',0,sh+.03,z)
 add('head','neck',0,sh+.105,z)
 add('hair','head',0,sh+.16,z+.12)
 for(const s of [-1,1]){
  add('collar'+s,'chest',s*.065,sh,z)
  add('arm'+s,'collar'+s,s*sx,sh,z)
  add('elbow'+s,'arm'+s,s*ex,ey,z+.02)
  add('wrist'+s,'elbow'+s,s*wx,wy,wz)
  add('hand'+s,'wrist'+s,s*(wx+.044),wy-.06,wz-.006)
  add('thigh'+s,'hips',s*.078,hip,z)
  add('knee'+s,'thigh'+s,s*.074,(hip+.09)*.5,fz-.024)
  add('ankle'+s,'knee'+s,s*.074,.105,fz)
  add('toe'+s,'ankle'+s,s*.074,.048,fz-.1)
  add('hem'+s,'hips',s*.1,hip,z)
 }
 return list
}

// Bake quantized GLB transforms before skinning. Share geometry, never bone state.
export function bindGeometry(source,id,mask){
 const bits=mask?atob(mask):null
 const mark=i=>(bits.charCodeAt(i>>3)>>(i&7))&1
 const rest=joints(id),ids=Object.fromEntries(rest.map((j,i)=>[j.name,i]))
 const [sh,sx,ex,ey,wx,wy,wz,hip,fz,dress,z0,bias]=fits[id]
 const geo=new T.BufferGeometry(),pos=source.geometry.attributes.position,n=pos.count
 geo.setIndex(source.geometry.index)
 geo.setAttribute('uv',source.geometry.attributes.uv)
 const xyz=new T.Float32BufferAttribute(new Float32Array(n*3),3)
 const slots=new T.Uint16BufferAttribute(new Uint16Array(n*4),4)
 const weights=new T.Float32BufferAttribute(new Float32Array(n*4),4)
 geo.setAttribute('position',xyz);geo.setAttribute('skinIndex',slots);geo.setAttribute('skinWeight',weights)
 const p=V(),arm=new Float32Array(n),weld=new Map(),alias=new Uint32Array(n)
 // Estimate sleeve membership in a tube around the calibrated arm.
 for(let i=0;i<n;i++){
  p.fromBufferAttribute(pos,i).applyMatrix4(source.matrixWorld)
  const key=p.x+','+p.y+','+p.z
  if(!weld.has(key))weld.set(key,i)
  alias[i]=weld.get(key)
  p.x-=bias
  xyz.setXYZ(i,p.x,p.y,p.z)
  const {y,z}=p,x=Math.abs(p.x)
  const a=clamp((sh-y)/(sh-ey)),b=clamp((ey-y)/(ey-wy)),c=clamp((wy-y)/.105)
  const dx=x-(sx+(ex-sx)*a+(wx-ex)*b+.073*c)
  const dz=z-(z0+.02*a+(wz-z0-.02)*b)
  const r=Math.hypot(dx,dz*.91)
  const radius=(id==='claude'||id==='qwen'?.11:.09)+.016*Math.sin(a*Math.PI)
  arm[i]=bits?mark(i):smooth(r,radius+.035,radius-.025)*smooth(x,.10,.17)*smooth(y,sh+.075,sh-.024)*smooth(y,wy-.155,wy-.105)
 }
 // Surface diffusion avoids pulling disconnected hair into a nearby sleeve.
 let idx=geo.index.array
 if(bits){
  const kept=[]
  for(let i=0;i<idx.length;i+=3){
   const a=idx[i],b=idx[i+1],c=idx[i+2]
   if(xyz.getY(a)<sh-.145&&(arm[a]!==arm[b]||arm[a]!==arm[c]))continue
   if(dress>.3&&xyz.getY(a)<.44&&(mark(a+n)!==mark(b+n)||mark(a+n)!==mark(c+n)))continue
   kept.push(a,b,c)
  }
  geo.setIndex(kept)
  idx=geo.index.array
 }
 const degree=new Uint16Array(n),sum=new Float32Array(n)
 for(const j of idx)degree[alias[j]]+=2
 for(let iter=0;iter<18;iter++){
  sum.fill(0)
  for(let i=0;i<idx.length;i+=3){
   const a=alias[idx[i]],b=alias[idx[i+1]],c=alias[idx[i+2]]
   sum[a]+=arm[b]+arm[c];sum[b]+=arm[c]+arm[a];sum[c]+=arm[a]+arm[b]
  }
  for(let i=0;i<n;i++)if(alias[i]===i&&degree[i]){
   const f=.35*arm[i]+.65*sum[i]/degree[i]
   arm[i]=iter<11?clamp((f-.5)*1.27+.5):f
  }
 }
 for(let i=0;i<n;i++){
  const x=xyz.getX(i),y=xyz.getY(i),z=xyz.getZ(i),s=x<0?-1:1
  const w=[]
  function add(name,v){if(v>0)w.push([ids[name],v])}
  const sleeve=arm[alias[i]]
  if(sleeve){
   const lower=smooth(y,ey+.063,ey-.063),hand=smooth(y,wy+.036,wy-.04)
   add('arm'+s,sleeve*(1-lower));add('elbow'+s,sleeve*(lower-hand))
   add('wrist'+s,sleeve*hand)
  }
  const body=1-sleeve
  const hair=body*smooth(z-z0,.13,.235)*smooth(y,hip-.22,hip+.2)
  const leg=(body-hair)*smooth(y,hip+.01,hip-.16)
  const top=body-hair-leg
  const head=smooth(y,sh+.014,sh+.13),spine=smooth(y,hip+.014,hip+.15)
  const chest=smooth(y,sh-.24,sh-.1)
  add('hair',hair);add('head',top*head);add('chest',top*(1-head)*chest)
  add('spine',top*(1-chest)*spine);add('hips',top*(1-spine))
  const boot=bits?mark(i+n):0
  const skirt=leg*(dress>.3&&!boot?1:0)
  const blend=smooth(x,-.25,.25)
  add('hem1',skirt*blend);add('hem-1',skirt*(1-blend))
  const knee=smooth(y,(hip+.09)/2+.095,(hip+.09)/2-.095)
  const shoe=smooth(y,.18,.075)
  add('thigh'+s,(leg-skirt)*(1-knee));add('knee'+s,(leg-skirt)*(knee-shoe))
  add('ankle'+s,(leg-skirt)*shoe)
  const best=w.sort((a,b)=>b[1]-a[1]).slice(0,4)
  const total=best.reduce((a,b)=>a+b[1],0)
  best.forEach(([bone,value],k)=>{slots.array[4*i+k]=bone;weights.array[4*i+k]=value/total})
 }
 geo.computeVertexNormals()
 geo.computeBoundingSphere()
 return {id,geo,rest,material:source.material}
}

function sidearm(){
 const gun=new T.Group()
 function part(x,y,z,w,h,d,color){
  const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color}))
  m.position.set(x,y,z);gun.add(m);return m
 }
 part(0,.06,-.075,.066,.08,.285,0x1c2138)
 part(0,.09,-.075,.069,.035,.25,0x596382)
 part(0,-.022,0,.049,.144,.061,0x1c2138).rotation.x=-.18
 part(0,.086,-.144,.07,.013,.1,0xffc72b)
 part(0,.113,-.166,.012,.016,.014,0xff5145)
 const muzzle=part(0,.058,-.29,.075,.075,.16,0xffde31)
 muzzle.rotation.z=.7;muzzle.visible=false
 return {gun,muzzle}
}
export function rig({id,geo,rest,material}){
 const bones={},base={},root=new T.Group()
 const mesh=new T.SkinnedMesh(geo,material)
 mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true
 root.add(mesh)
 for(const {name,parent,pos} of rest){
  const b=bones[name]=new T.Bone()
  b.name=name;base[name]=pos
  b.position.copy(pos)
  if(parent)b.position.sub(base[parent])
  ;(parent?bones[parent]:mesh).add(b)
 }
 mesh.updateMatrixWorld(true)
 const skeleton=new T.Skeleton(Object.values(bones))
 mesh.bind(skeleton)
 // Generated outfits are hollow below the skirt and at some sleeve seams.
 // A fitted lining moves with the underlying limb and closes those openings.
 const linings=[]
 function lining(parent,child,radius,color){
  const v=bones[child].position.clone()
  const m=new T.Mesh(new T.CapsuleGeometry(radius,v.length(),4,10),new T.MeshBasicMaterial({color}))
  m.quaternion.setFromUnitVectors(V(0,1,0),v.clone().normalize())
  m.position.copy(v).multiplyScalar(.5)
  bones[parent].add(m);linings.push(m)
 }
 for(const s of [-1,1]){
  if(fits[id][9]>.3){
   lining('thigh'+s,'knee'+s,.039,0xd9d1ed)
   lining('knee'+s,'ankle'+s,.041,id==='claude'?0xe6cfc3:0xf1edff)
  }
  if(id==='chatgpt'){
   const boot=new T.Mesh(new T.SphereGeometry(1,14,10),new T.MeshBasicMaterial({color:0xd1c6e8}))
   boot.scale.set(.054,.057,.114);boot.position.set(0,-.048,-.043)
   bones['ankle'+s].add(boot);linings.push(boot)
  }
  const shade=({deepseek:0x24204d,claude:0xeed1bb,qwen:0x484387,chatgpt:0xf0e9ff,gemini:0x493579,grok:0x2e1d2e})[id]??0x303451
  lining('arm'+s,'elbow'+s,.043,shade)
  lining('elbow'+s,'wrist'+s,.036,shade)
 }
 const {gun,muzzle}=sidearm()
 const mag=new T.Mesh(new T.BoxGeometry(.041,.102,.052),new T.MeshBasicMaterial({color:0x454761}))
 gun.add(mag)
 bones.hand1.add(gun)
 
 // Analytic two-link solve. The elbow pole is below and outside the shoulder.
 function reach(s,goal,mix){
  const arm=bones['arm'+s],fore=bones['elbow'+s],wrist=bones['wrist'+s]
  const a=fore.position.clone(),b=wrist.position.clone()
  const l=a.length(),r=b.length()
  const ray=goal.clone().sub(base['arm'+s])
  const d=T.MathUtils.clamp(ray.length(),Math.abs(l-r)+.001,l+r-.001)
  ray.normalize()
  const along=(l*l-r*r+d*d)/(2*d)
  const pole=V(s*.54,-1,.35)
  pole.addScaledVector(ray,-pole.dot(ray)).normalize()
  const upper=ray.clone().multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,l*l-along*along)))
  const lower=ray.multiplyScalar(d).sub(upper)
  const q=new T.Quaternion().setFromUnitVectors(a.normalize(),upper.normalize())
  const f=new T.Quaternion().setFromUnitVectors(b.normalize(),lower.normalize())
  arm.quaternion.slerp(q,mix)
  fore.quaternion.slerp(q.clone().invert().multiply(f),mix)
 }
 let crouch=0,lean=0,twist=0,ready=0,gait=0,runWeight=0,door=0
 let time=0,phase=0,stride=0,aim=0,air=0,kick=0,hit=0,landing=0,fall=0,wasAir=false,hold=0,reload=0
 function pose(dt,m={}){
  const {forward=0,side=0,sprint=false,jump=0,pitch=0,seat=0,steer=0,down=false}=m
  const damp=(a,b,k=15)=>T.MathUtils.damp(a,b,k,dt)
  time+=dt
  const fist=m.fist||0
  const roll=m.rolling?m.roll:0
  const tuck=T.MathUtils.smoothstep(roll,0,.28)*(1-T.MathUtils.smoothstep(roll,.72,1))
  const rotate=-Math.PI*2*T.MathUtils.smoothstep(roll,.12,.88)
  const torso=1-seat
  const turn=m.turn||0
  twist=damp(twist,turn*torso,11)
  crouch=damp(crouch,m.crouch&&!down?1:0,12)
  ready=damp(ready,m.weapon&&!down&&!m.rolling&&!seat?1:0,14)
  runWeight=damp(runWeight,sprint?1:0,11)
  lean=damp(lean,((m.brake||0)-(m.accelerate||0))*.26,12)
  door=damp(door,m.door||0,18)
  if(m.fire){kick=1;hold=.42;aim=1}
  if(m.hit)hit=1
  if(wasAir&&!m.air)landing=1
  wasAir=m.air
  hold-=dt
  if(m.reload)hold=.3
  reload=damp(reload,m.reload?1:0,22)
  aim=damp(aim,!down&&!m.rolling&&(m.aim||hold>0)?1:0,22)
  air=damp(air,m.air?1:0)
  stride=damp(stride,m.moving&&!down?1:0)
  fall=damp(fall,down?1:0,down?5:14)
  const step=stride*(1-air)*(1-seat)*(1-fall)*(1-tuck)
  const speed=m.speed??(sprint?6.4:m.aim?1.95:2.65)
  // Contact covers a shorter fraction of a running stride than a walking stride.
  const contact=.52-.17*runWeight
  const strideLength=.79+.48*runWeight-.26*crouch
  gait=(gait+dt*speed*contact/strideLength)%1
  phase=2*Math.PI*gait
  const cycle=Math.sin(phase),breath=Math.sin(time*2.7)
  const swing=Math.cos(phase)*step*(.51+.22*runWeight),bounce=Math.sin(phase)**2*step
  const hips=bones.hips
  hips.position.copy(base.hips)
  hips.position.y+=.005*breath+(.05+.045*runWeight)*bounce-.105*landing-.06*air-.095*step-.29*crouch-.08*door
  hips.position.x+=.033*step*Math.sin(phase+.45)+.024*twist
  hips.position.y=T.MathUtils.lerp(hips.position.y,.53,seat)
  hips.position.y=T.MathUtils.lerp(hips.position.y,.15,fall)
  hips.position.z+=fall*.36
  hips.position.y=T.MathUtils.lerp(hips.position.y,.53,tuck)
  hips.rotation.set(-fall*1.52+rotate,.105*swing*(1-aim)-.24*twist,.042*swing-.26*tuck)
  bones.spine.rotation.set(-.045*step-.15*step*runWeight-.24*landing+.21*hit+.07*seat+lean-.29*crouch-.24*door-1.19*tuck,.16*twist,-hit*.12+.16*twist*step)
  bones.chest.rotation.set(.014*breath+aim*pitch*.52+.058*kick,-.2*swing*(1-aim)+.08*aim+.46*fist,0)
  bones.neck.rotation.x=.08*step+.15*crouch-.32*tuck
  bones.head.rotation.set(pitch*.42-.1*hit+.12*crouch-.53*tuck,.08*swing*(1-aim)+.19*twist,-.02*breath)
  bones.hair.rotation.set(-.08*step-.09*air+.045*Math.sin(phase-.5)*stride,0,.055*swing)
  for(const s of [-1,1]){
   const u=(gait+(s<0?.5:0))%1
   const recovery=clamp((u-contact)/(1-contact))
   const liftFoot=Math.sin(Math.PI*recovery)**2*(fits[id][9]>.3?.58:1)
   const travel=(u<contact?.5-u/contact:T.MathUtils.smoothstep(recovery,0,1)-.5)*strideLength*step
   const groundHeight=hips.position.y-.105-liftFoot*(.135+.26*runWeight)*step
   const maxLeg=base.hips.y-.105
   const offset=travel*(fits[id][9]>.3?.84:1)
   const spread=offset*side
   const reachY=Math.max(.3,groundHeight)
   const reachZ=offset*forward
   const length=Math.hypot(reachY,spread,reachZ)
   const bend=2*Math.acos(clamp(length/maxLeg))*(1-air)*(1-fall)
   const turnStep=Math.abs(twist)*(1-step)*Math.max(0,s*Math.sin(12*time))
   const thigh=Math.atan2(reachZ,reachY)+bend*.5+air*(s>0?1.02:.48)+.32*fall+.27*turnStep
   const lift=T.MathUtils.lerp(T.MathUtils.lerp(thigh,1.42,seat),1.94,tuck)
   bones['thigh'+s].rotation.set(lift,-.15*twist,s*(.035+.075*air+.13*crouch)+Math.atan2(spread,reachY))
   const knee=T.MathUtils.lerp(bend+air*(jump>0?.87:1.12)+.5*fall+.44*turnStep,1.12,seat)
   bones['knee'+s].rotation.x=-T.MathUtils.lerp(knee,2.19,tuck)
   bones['ankle'+s].rotation.x=(knee-lift-.38*liftFoot*step)*(1-tuck)
   bones['toe'+s].rotation.x=-liftFoot*.2*step
   bones['hem'+s].rotation.set(lift*.77+seat*.18+.025*breath,0,.12*side*swing)
   const arm=bones['arm'+s],elbow=bones['elbow'+s]
   arm.rotation.set(-s*swing*.92+.28*air+1.02*tuck,0,s*(.025*breath+.28*air+.14*fall))
   elbow.rotation.set(.05+.37*step+.57*runWeight*step+.33*air+1.29*tuck,0,0)
   bones['collar'+s].rotation.z=s*(.05*air+.04*aim)
   bones['wrist'+s].rotation.x=-.21*aim+.11*step
   const reloadPhase=reload*Math.sin((m.reload||0)*Math.PI/1.2)
   const goal=seat>0?V(s*.165,base.chest.y+.08+s*steer*.1,-.45):
    V(s>0?.125:.005,base['arm'+s].y-.06+.18*pitch-.17*reloadPhase+(s<0?-.08-.21*reloadPhase:0)+.04*kick,
      base.hips.z-(s>0?.49:.405)+.18*reloadPhase+.065*kick)
   if(Math.abs(fist)>.01){
    const extension=Math.max(0,s*fist)
    reach(s,V(s*.14,base['arm'+s].y+.04,base.hips.z-.19-.45*extension),clamp(Math.abs(fist)*2.4))
   }else if(door>.01&&s===1&&seat<.7){
    goal.set(.42,base.chest.y-.24,-.33)
    reach(s,goal,door)
   }else{
    const carry=ready*(1-aim)
    goal.lerp(V(s>0?.16:-.07,base.chest.y-.18,base.hips.z-.34),carry)
    reach(s,goal,Math.max(seat,ready,aim)*(1-tuck))
   }
  }
  // Ground the support ankle without forcing both feet flat during flight.
  if(step>.01&&air<.1&&fall<.1&&seat===0&&!m.rolling){
   hips.updateMatrixWorld(true)
   const inv=mesh.matrixWorld.clone().invert()
   const footY=s=>V().setFromMatrixPosition(bones['ankle'+s].matrixWorld).applyMatrix4(inv).y
   const gap=Math.min(footY(1),footY(-1))-.105
   hips.position.y-=T.MathUtils.clamp(gap,-.055,sprint?.105:.17)*step
  }
  // A tumbling body changes its support point from feet to shoulder/back.
  // Probe the deformed mesh in rig space instead of rotating through the floor.
  if((m.rolling||fall>.04)&&geo.attributes.position){
   root.updateWorldMatrix(true,true)
   mesh.bindMatrixInverse.copy(mesh.matrixWorld).invert()
   const positions=geo.attributes.position,point=V()
   let floor=Infinity
   for(let i=0;i<positions.count;i+=31){
    point.fromBufferAttribute(positions,i)
    mesh.applyBoneTransform(i,point)
    floor=Math.min(floor,point.y)
   }
   hips.position.y+=(.017-floor)*Math.max(tuck,fall)
  }
  gun.visible=(ready>.14||aim>.1||!!m.fire)&&seat<.1&&!down&&!m.rolling&&!fist
  if(gun.visible){
   const q=new T.Quaternion().setFromEuler(new T.Euler(pitch+.32*kick+.48*reload-.82*ready*(1-aim),-.13*reload,0))
   const chain=[]
   for(let b=bones.hand1;b?.isBone;b=b.parent)chain.push(b)
   for(const b of chain.reverse())q.premultiply(b.quaternion.clone().invert())
   gun.quaternion.copy(q)
  }
  mag.position.set(0,-.052-.19*Math.sin(Math.PI*(m.reload||0)/1.2),.007)
  muzzle.visible=!!m.fire
  kick*=Math.exp(-dt*16);hit*=Math.exp(-dt*9);landing*=Math.exp(-dt*11)
 }
 return {root,bones,mesh,gun,muzzle,pose,dispose(){skeleton.dispose();linings.concat(gun.children).forEach(o=>{o.geometry.dispose();o.material.dispose()})}}
}
