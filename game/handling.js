import * as T from 'three'

// Exact exponential recovery keeps the sight response independent of refresh rate.
export function handling(){
 let rise=0,kick=0,bloom=0
 return {
  reset(){rise=kick=bloom=0},
  advance(dt){
   rise*=Math.exp(-7*dt)
   kick*=Math.exp(-22*dt)
   bloom*=Math.exp(-5*dt)
   return rise+kick
  },
  fire(steady,crouch){
   const scale=(steady?.65:1)*(crouch?.76:1)
   rise=Math.min(.052,rise+.017*scale)
   kick=.014*scale
   bloom=Math.min(.03,bloom+.009*scale)
   return .017*scale+kick
  },
  spread(steady,pose,air){
   return ((steady?.0016:.007)+pose.speed*.002+bloom)*(pose.crouch?.7:1)+(air?.028:0)
  }
 }
}

// Closest point on an upright target segment. Ray and target are in world space.
export function sightline(origin,ray,feet){
 const d=feet.clone().sub(origin)
 const flat=ray.x*ray.x+ray.z*ray.z
 if(flat<1e-6)return null
 const along=(ray.x*d.x+ray.z*d.z)/flat
 d.y+=T.MathUtils.clamp(ray.y*along-d.y,.35,1.62)
 const t=d.dot(ray)
 if(t<=0||t>60||d.addScaledVector(ray,-t).lengthSq()>.34**2)return null
 return origin.clone().addScaledVector(ray,t)
}
