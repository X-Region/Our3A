export function build(scene,style,{shape,facades,signs,bright}){
 const {seed,facade,accent,roof,floors}=scene
 let state=seed
 const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 const x=(style%3-1)*96,z=(Math.floor(style/3)-1)*96
 const offsets=[-39,-22,22,39]
 for(let u=0;u<4;u++)for(let v=0;v<4;v++){
   const X=x+offsets[u],Z=z+offsets[v],H=floors[u*4+v]*2.7
   const w=12+rand()*2,d=12+rand()*2,m=facades[(facade+Math.floor(rand()*2))%6]
   if(!H)continue
   shape(X,2.6,Z,w+.6,5,d+.6,0x315977)
   for(let a of [-1,1]){
    shape(X+a*w*.5,H*.5+5,Z,.38,H,.35,0xf7f4ec)
    shape(X,4.7,Z+a*(d*.5+.85),w+.65,.3,1.7,0xe7ecec)
    shape(X+a*(w*.5+.85),4.7,Z,1.7,.3,d+.65,0xe7ecec)
   }
   shape(X,(H+10)/2,Z,w,H,d,0xffffff,m)
   for(let y of [4.75,H+5]) shape(X,y,Z,w+.4,.25,d+.4,accent,bright)
   for(let y=11;y<H+5;y+=6)shape(X,y,Z,w+.15,.26,d+.15,0x47567a)
   shape(X,H+6,Z,7,2,9,0xcdd7e5)
   if(roof===2)shape(X,H+7.2,Z,7.5,.5,9.5,accent,bright)
   if(roof===1||H>35){shape(X,H+10,Z,.18,10,.18,0x3b3754);shape(X,H+15,Z,.36,.4,.36,0xff3044,bright)}
   for(let s of [-1,1]){
    shape(X+s*(w/2+.14),3.45,Z,1,1.7,9,0xffffff,signs[(style+u+v)%9])
    shape(X,3.45,Z+s*(d/2+.14),9,1.7,1,0xffffff,signs[(style+u+v+2)%9])
    for(let t of [-6,-2,2,6]){
     shape(X+s*(w/2+.32),1.42,Z+t,.1,2.3,3.3,0x5592ac)
     shape(X+t,1.42,Z+s*(d/2+.32),3.3,2.3,.1,0x5592ac)
    }
   }
  }

 for(const [dx,y,dz,w,h,d,color] of scene.boxes??[])shape(x+dx,y,z+dz,w,h,d,color,bright)
}
