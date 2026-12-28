import * as T from 'three'

// Paint a panorama once, using angular coordinates in the sky shader.
export function summerSky(paint){
 let n=567
 const r=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
 const tex=paint(4096,768,g=>{
  let grad=g.createLinearGradient(0,0,0,768)
  grad.addColorStop(0,'#224dc3');grad.addColorStop(.54,'#1a99f7')
  grad.addColorStop(.78,'#50d9ff');grad.addColorStop(1,'#fff9dd')
  g.fillStyle=grad;g.fillRect(0,0,4096,768)
  const oval=(x,y,w,h,col)=>{
   g.fillStyle=col;g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fill()
  }
  for(let i=0;i<76;i++){
   let x=r()*4096,y=490+r()*275,w=35+r()*118
   if(Math.abs(x-2048)<240)continue
   oval(x,y,w,1+r()*5,'#f0ffffaa')
  }
  for(let i=0;i<34;i++){
   const x=i===0?1971:i===1?2174:r()*4096,y=i<2?695:530+r()*230,w=i<2?72:20+r()*90
   if(i>1&&Math.abs(x-2048)<300)continue
   const blobs=[]
   for(let j=0;j<52;j++){
    const dx=r()*2-1,a=(1-Math.abs(dx))
    blobs.push([x+dx*w,y-w*a*r()*1.3,(.08+r()*.3)*w*(.5+a)])
   }
   for(let [u,v,b] of blobs)oval(u,v,b*1.2,b,'#fbfeff')
   for(let [u,v,b] of blobs)oval(u+b*.1,v+b*.36,b*.94,b*.79,'#d3eeff')
   for(let [u,v,b] of blobs)if(v>y-w*.36)oval(u,v+b*.55,b,b*.5,'#a8dbfc')
   oval(x,y+w*.18,w*1.55,5,'#e7f7ff')
  }
  g.strokeStyle='#ffffffd9';g.lineWidth=1.6
  g.beginPath();g.moveTo(1795,415);g.lineTo(1950,612);g.stroke()
 }).map
 return new T.Mesh(new T.SphereGeometry(380,40,24),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{pano:{value:tex}},
  vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform sampler2D pano;varying vec3 v;void main(){
    vec3 d=normalize(v);
    gl_FragColor=texture2D(pano,vec2(.5+atan(d.x,-d.z)/6.283185,asin(d.y)*.9));
    #include <colorspace_fragment>
  }`
 }))
}

export function shops(paint,rand){
 const facades=['#f9f2d9','#5fa6cf','#ffdbc0','#eef2f2','#b3c3dd','#a5dded'].map((base,i)=>paint(512,1024,g=>{
  g.fillStyle=base;g.fillRect(0,0,512,1024)
  const glass=i%2
  for(let a=0;a<8;a++)for(let b=0;b<12;b++){
   const x=a*64,y=b*85,w=glass?62:46,h=glass?80:54
   g.fillStyle='#364963';g.fillRect(x,y,w,h)
   g.fillStyle=['#445882','#4782b1','#87bbe3','#a7d9ee','#cbe9fc'][Math.min(4,Math.floor((12-b)*.27+rand()*1.5))]
   g.fillRect(x+2,y+6,w-4,h-8)
   g.fillStyle='#fcfaff80';g.fillRect(x+5,y+6,3,h-9);g.fillRect(x+3,y+h-4,w-5,3)
   if(rand()<.24){g.fillStyle='#ffedc8be';g.fillRect(x+2,y+5,w-4,h*.5)}
   if(!glass){g.fillStyle='#63708a';g.fillRect(x+21,y,3,h);g.fillRect(x,y+h,w,4)}
  }
  g.fillStyle='#fff6';g.beginPath();g.moveTo(0,148);g.lineTo(512,630);g.lineTo(512,710);g.lineTo(0,177);g.fill()
 }))
 const signs=['星 海 電 器','BAY ! MART','汽 水 社','春 日 书 店','GAME UP','喵 喵 茶','音 楽 堂','海 辺 食 堂','WAVE FM'].map((s,i)=>paint(512,96,g=>{
  g.fillStyle=['#ec3c58','#0669c2','#00ab97','#e8453e','#583ad8'][i%5];g.fillRect(0,0,512,96)
  g.fillStyle='#fff';g.font='italic 900 65px "Microsoft YaHei",Arial';g.textAlign='center';g.fillText(s,256,71)
  g.fillStyle='#ffe839';g.fillRect(0,86,512,6)
 }))
 return {facades,signs}
}

export function summerStreet({shape,paint,bright,diffuse,cube,rand,scene}){
 const blob=new T.DodecahedronGeometry(1,0)
 const greens=[0x216e77,0x21986e,0x65c84d,0xb7e94d],pinks=[0x91529b,0xe975a1,0xffabc7,0xffe7ef]
 function tree(x,z,blossom){
  let h=3+rand()*1.2,colors=blossom?pinks:greens
  shape(x,h*.5,z,.28,h,.28,0x473a55)
  shape(x,.37,z,2,.4,1.55,0xf8f4e7)
  for(let k=0;k<24;k++){
   let a=k*2.39,f=k/24,dist=1.45-f*.85
   shape(x+dist*Math.cos(a),h+f*2.2,z+dist*Math.sin(a),1.04,.82,1.1,colors[Math.floor(f*4)],bright,blob,a,rand()*.6)
   if(k%2===0)shape(x+(dist+1)*Math.cos(a),h+f*2.4+.12,z+(dist+1)*Math.sin(a),.45,.34,.44,colors[Math.min(3,1+Math.floor(f*4))],bright,blob,a,0)
  }
 }
 // Harbor City skyline beyond the playable grid
 for(let i=0;i<15;i++){
  const h=12+(i*13)%31
  shape(-120+i*17,h/2,-178,14,h,12,0x5588b4)
 }
 const tower=new T.CylinderGeometry(.5,.88,1,12)
 shape(0,32,-167,3.7,64,3.7,0x527196,diffuse,tower)
 shape(0,63,-167,11,8,11,0x214e83,diffuse,tower)
 for(let y of [59,64,67])shape(0,y,-167,12,.5,12,0xf5faff,bright,tower)
 shape(0,75,-167,1.2,23,1.2,0xef4261)
 for(let y of [69,74,79,84])shape(0,y,-167,1.3,2,1.3,0xffffff)
 const ads=['星野書店','青空汽水','海風食堂','漫画喫茶','夢想電玩','夏日劇場'].map((t,i)=>paint(128,512,g=>{
  g.fillStyle=['#ec3055','#008ab2','#ff652b','#6335db','#fa306d','#005ed4'][i]
  g.fillRect(0,0,128,512);g.strokeStyle='#fff';g.lineWidth=5;g.strokeRect(6,6,116,500)
  g.fillStyle='#fff';g.font='900 92px "Microsoft YaHei"';g.textAlign='center'
  Array.from(t).forEach((c,j)=>g.fillText(c,64,109+j*118))
 }))
 const lights=paint(256,96,g=>{
  g.fillStyle='#12243c';g.fillRect(0,0,256,96)
  for(let j=0;j<3;j++){g.fillStyle=j?'#465067':'#00ffb5';g.beginPath();g.arc(47+j*81,48,31,0,7);g.fill()}
 })
 for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
  const x=i*96,z=j*96
  for(let s of [-1,1]){
   const a=x+s*10.6,b=z+s*10.5
   shape(a,3.8,b,.19,7.6,.19,0x34435d)
   shape(a-s*2.65,6.1,b,5.4,.11,.13,0x253953)
   shape(a-s*4.5,5.73,b,1.7,.69,.32,0xffffff,lights)
   shape(a-s*4.5,6.1,b,1.8,.09,.56,0x253953)
   for(let k=0;k<3;k++){
    let t=z+17+k*25
    shape(x+13.35*s,8.3+k*1.5,t,1.7,6.8,.37,0xffffff,ads[(i+2*j+k+12+(s>0?3:0))%6])
    shape(x+14.95*s,10.3+k*1.5,t,2,.13,.12,0x344866)
   }
   for(let k=14;k<82;k+=4){
    shape(x+s*10,.5,z+k,.085,.9,.085,0x244669)
    shape(x+s*10,.97,z+k,.09,.08,4,0xfafbf7)
    shape(x+s*10,.55,z+k,.07,.07,4,0x366674)
   }
  }
  for(let k=0;k<8;k++){
   const ang=(k-3.5)*.034
   for(let y of [8.1,8.32])shape(x+(k-3.5)*3,y+Math.pow(k-3.5,2)*.05,z-11,3.04,.035,.035,0x343b64,bright,cube,0,ang)
  }
 }
 return tree
}
