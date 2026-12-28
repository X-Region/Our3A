import * as T from 'three'

// Slalom around the boulevard: a straight, two right turns, then the return lane.
export function challenge(scene,progress){
 const route=[[2,-26,0],[2,-77,0],[48,-94,1],[98,-42,2],[98,29,2]]
 const hoop=new T.Group()
 scene.add(hoop)
 for(const s of [-1,1]){
  const pillar=new T.Mesh(new T.BoxGeometry(.36,5,.36),new T.MeshBasicMaterial({color:0xffd72c}))
  pillar.position.set(s*5,2.5,0);hoop.add(pillar)
 }
 const stripe=new T.Mesh(new T.BoxGeometry(10.4,.38,.38),new T.MeshBasicMaterial({color:0xff2456}))
 stripe.position.y=5;hoop.add(stripe)
 const glass=new T.Mesh(new T.PlaneGeometry(10,5),new T.MeshBasicMaterial({color:0xffd928,opacity:.22,transparent:true,side:T.DoubleSide,depthWrite:false}))
 glass.position.y=2.5;hoop.add(glass)
 for(let s of [-1,1]){
  const chevron=new T.Mesh(new T.BoxGeometry(1.3,.36,.28),new T.MeshBasicMaterial({color:0xffffec}))
  chevron.position.set(.49*s,6,0);chevron.rotation.z=s*.6;hoop.add(chevron)
 }
 let step=0,time=0
 hoop.visible=false
 function position(){
  const [x,z,dir]=route[step]
  hoop.position.set(x,0,z);hoop.rotation.y=dir*Math.PI/2
 }
 return {
  start(){step=0;time=0;position();hoop.visible=true},
  stop(){hoop.visible=false;progress(null)},
  update(p,dt){
   if(!hoop.visible)return
   time+=dt
   const [x,z,dir]=route[step]
   const dx=x-p.x,dz=z-p.z
   if(Math.abs(dir===1?dx:dz)<1.5&&Math.abs(dir===1?dz:dx)<5){
    if(++step===route.length){hoop.visible=false;progress('完赛 · '+time.toFixed(1)+' 秒',true);return}
    position()
   }
   progress((step+1)+'/5　'+['向北直行','前方路口右转','向东，下个路口右转','向南直行','向南冲线'][step]+'　'+Math.round(hoop.position.distanceTo(p))+' m',false,hoop.position)
  }
 }
}
