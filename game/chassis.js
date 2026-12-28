// Metres, seconds, radians. World velocity survives a change in heading.
const h=1/120
const clamp=(x,n)=>Math.max(-n,Math.min(n,x))
const damp=(x,to,k)=>x+(to-x)*(1-Math.exp(-k*h))
const road=(x,z)=>Math.max(Math.abs(x),Math.abs(z))<=143&&
 Math.min(Math.abs(x-96*Math.round(x/96)),Math.abs(z-96*Math.round(z/96)))<=8.7
export function chassis(){
 let bank,vx,vz,reverseDelay
 const s={reset,advance}
 function reset(yaw=0){
  bank=vx=vz=reverseDelay=0
  Object.assign(s,{speed:0,yaw,steer:0,angle:0,spin:0,slip:0,rate:0,roll:0,pitch:0,follow:yaw,impact:0,brake:false})
 }
 function advance(dt,p,throttle,turn,hand){
  bank+=dt
  while(bank>=h-1e-10){
   bank-=h
   const sin=Math.sin(s.yaw),cos=Math.cos(s.yaw)
   let f=-vx*sin-vz*cos,l=vx*cos-vz*sin
   const v=Math.abs(f),braking=throttle*f<0
   s.brake=hand||braking
   if(braking)reverseDelay=.16
   else reverseDelay=throttle<0?Math.max(0,reverseDelay-h):0
   const force=braking||reverseDelay||hand?0:throttle*(throttle<0?5.4:9.1/(1+.024*v))
   const drag=.72+.0041*v*v+(hand?8.6:braking?12:0)
   const next=Math.max(-10,clamp(f-clamp(f,drag*h)+force*h,34))
   s.pitch=damp(s.pitch,clamp((next-f)/h*.0028,.036),9)
   f=next
   s.steer=damp(s.steer,turn,turn?8:13)
   s.angle=s.steer*(.57/(1+.0038*v*v))
   // Bicycle steering, capped by cornering grip. Rear lock loosens the tail.
   const rate=clamp(f*Math.tan(s.angle)/2.92,(hand?18:12)/Math.max(7,v))
   s.rate=damp(s.rate,rate,hand?6:11)
   s.roll=damp(s.roll,-clamp(s.rate*f*.0045,.058),8)
   l-=clamp(l*(1-Math.exp(-(hand?1.25:10)*h)),(hand?3:15)*h)
   s.slip=l
   vx=-sin*f+cos*l
   vz=-cos*f-sin*l
   s.impact*=Math.exp(-11*h)
   const x=p.x+vx*h,z=p.z+vz*h
   if(road(x,p.z))p.x=x
   else {s.impact=Math.max(s.impact,Math.abs(vx));vx*=-.16;vz*=.88}
   if(road(p.x,z))p.z=z
   else {s.impact=Math.max(s.impact,Math.abs(vz));vz*=-.16;vx*=.88}
   s.spin-=f*h/.374
   s.yaw+=s.rate*h
   s.follow=damp(s.follow,s.yaw,7)
   s.speed=Math.hypot(vx,vz)
  }
 }
 reset()
 return s
}
