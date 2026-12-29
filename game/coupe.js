import * as T from 'three'

// Bodywork is lofted from transverse sections, with painted facets and ink edges.
export function coupe(scene,paint){
 const frame=new T.Group(),root=new T.Group(),wheels=[],lights=[]
 scene.add(frame);frame.add(root)
 frame.userData=root.userData
 frame.userData.suspension=s=>{
  root.rotation.set(s.pitch,0,s.roll)
  for(const hub of wheels){
   hub.rotation.set(s.spin,hub.position.z<0?s.angle:0,0,'YXZ')
  }
  for(const lamp of lights)lamp.material.color.setHex(s.brake?0xfff5c4:0xff194a)
 }
 const ink=0x161934, cherry=0xed1e4c
 const hinge=new T.Group()
 hinge.position.set(1.04,0,-1.03)
 root.add(hinge)
 root.userData.door=open=>{hinge.rotation.y=open*1.04}
 function panel(coords,color,edge=true,door=false,glass=false){
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(coords.flat(),3))
  const idx=[]
  for(let n=2;n<coords.length;n++)idx.push(0,n-1,n)
  geometry.setIndex(idx);geometry.computeVertexNormals()
  const parent=door?hinge:root
  if(door)geometry.translate(-hinge.position.x,0,-hinge.position.z)
  const material=glass||color===0xff194a?new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:glass,opacity:glass?.42:1,depthWrite:!glass}):
   new T.MeshPhongMaterial({color,side:T.DoubleSide,flatShading:true,specular:0x666079,shininess:32})
  parent.add(new T.Mesh(geometry,material))
  if(color===0xff194a)lights.push(parent.children.at(-1))
  if(edge)parent.add(new T.LineLoop(geometry.clone().setIndex(null),new T.LineBasicMaterial({color:ink})))
 }
 function box(x,y,z,w,h,d,color){
  const m=new T.Mesh(new T.BoxGeometry(w,h,d),color.isMaterial?color:new T.MeshBasicMaterial({color}))
  m.position.set(x,y,z);root.add(m);return m
 }
 const wheel=new T.Group()
 wheel.position.set(.39,.805,-.206)
 const rim=new T.Mesh(new T.TorusGeometry(.155,.016,8,24),new T.MeshBasicMaterial({color:ink}))
 wheel.add(rim)
 const bar=new T.Mesh(new T.BoxGeometry(.295,.04,.026),rim.material)
 wheel.add(bar);root.add(wheel)
 root.userData.steer=value=>{wheel.rotation.z=value*.55}
 for(const s of [-1,1]){
  box(s*.39,.39,.19,.57,.12,.56,ink)
  box(s*.39,.71,.456,.55,.695,.115,ink).rotation.x=.13
 }
 const rows=[
 // length, shoulder, waist, top width, roof
  [-2.36,.94,.63,.73,.73],[-1.7,1.12,.87,.83,.93],[-1.03,1.08,.91,.86,.97],
  [-.36,1.02,.92,.72,1.42],[.43,1.05,.96,.71,1.45],[1.55,1.16,1.03,.83,1.073],
  [2.08,1.12,.98,.9,1.04],[2.31,.99,.93,.82,.98]
 ]
 function section([z,w,y,t,h],s){
  return [[s*.88,.2,z],[s*w,.43,z],[s*w,y-.08,z],[s*(w-.045),y,z],[s*t,h,z],[0,h,z]]
 }
 for(let s of [-1,1]){
  rows.slice(1).forEach((row,i)=>{
   const a=section(rows[i],s),b=section(row,s)
   const colors=[ink,0xb01745,0xff5770,(i===3||i===2)?0x21335b:0xff3455,(i===4||i===2)?0x243765:0xff425c]
   colors.forEach((col,k)=>panel([a[k],b[k],b[k+1],a[k+1]],col,k<4,s===1&&i>=2&&i<=3&&k<4,(k===3&&(i===2||i===3))||(k===4&&i===2)))
  })
  panel(section(rows[7],s).concat([[0,.2,2.31]]),cherry,false)
  panel(section(rows[0],s).concat([[0,.2,-2.36]]),cherry,false)
  panel([[0,.84,2.323],[s*1.01,.91,2.322],[s*.96,.66,2.323],[0,.63,2.324]],ink)
  panel([[s*.29,.786,2.33],[s*.96,.86,2.33],[s*.9,.741,2.33],[s*.49,.713,2.33]],0xff194a,false)
  panel([[s*.35,.786,2.34],[s*.948,.855,2.34],[s*.89,.814,2.34],[s*.43,.762,2.34]],0xfff7da,false)
  panel([[0,.406,2.332],[s*.56,.406,2.332],[s*.966,.59,2.332],[s*.98,.35,2.332],[s*.86,.2,2.332],[0,.2,2.332]],ink,false)
  panel([[s*.74,1.456,.43],[s*.878,1.079,1.56],[s*.985,1.052,1.52],[s*.826,1.39,.42]],0xff5166)
  for(let i=0;i<4;i++){
   const y=1.141+i*.05,z=1.368-i*.15
   box(s*.36,y+.007,z,.73,.013,.027,0x546291)
  }
  for(let a of [-1,1]){
   const hub=new T.Group()
   hub.position.set(s*.997,.38,a*1.46);frame.add(hub);wheels.push(hub)
   const tire=new T.Mesh(new T.CylinderGeometry(.374,.374,.283,24),new T.MeshBasicMaterial({color:0x10132c}))
   tire.rotation.z=Math.PI/2;hub.add(tire)
   const cap=new T.Mesh(new T.CylinderGeometry(.245,.245,.02,12),new T.MeshBasicMaterial({color:0x7c92b6}))
   cap.rotation.z=Math.PI/2;cap.position.x=s*.143;hub.add(cap)
  }
  box(s*1.123,1.02,-.69,.32,.106,.16,ink).rotation.z=s*.16
  box(s*1.19,1.075,-.69,.21,.052,.159,0xff4057)
  box(s*.684,1.14,1.95,.064,.28,.13,ink).rotation.x=.52
  box(s*1.141,1.276,1.96,.05,.157,.4,ink)
  box(s*.82,.392,2.35,.228,.09,.1,0x929ec2)
  box(s*.82,.392,2.407,.185,.063,.01,ink)
  for(let j=0;j<3;j++)box(s*(.28+j*.13),.295,2.34,.035,.182,.108,0x323a57)
 }
 box(0,1.263,1.98,2.26,.061,.275,ink)
 box(0,1.299,1.98,2.25,.016,.24,0xffe6d7)
 box(0,1.437,.05,.47,.014,.787,ink).rotation.x=-.038
 box(0,1.449,.05,.082,.01,.787,0xff4669).rotation.x=-.038
 box(0,.758,2.35,.102,.084,.03,0xffffff).rotation.z=.77
 box(0,.53,2.345,.52,.178,.043,paint(256,80,g=>{
  g.fillStyle='#ffe437';g.fillRect(0,0,256,80);g.fillStyle='#13172e';g.font='italic 900 57px Arial';g.fillText('OUR 3A',13,61)
 }))
 const shadow=new T.Mesh(new T.PlaneGeometry(3.4,5.8),new T.ShaderMaterial({
 transparent:true,depthWrite:false,
 vertexShader:`varying vec2 coord;void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 coord;void main(){vec2 p=abs(coord-.5);gl_FragColor=vec4(.055,.045,.17,.78*(1.-smoothstep(.32,.49,max(p.x,p.y*.92))));}`
 }))
 shadow.rotation.x=-Math.PI/2;shadow.position.y=.04;frame.add(shadow)
 return frame
}
